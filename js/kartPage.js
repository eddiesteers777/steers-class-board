/* ==========================================
   Anchor Board — kart country, the page round the driving (Dec 26 2026, QUEUE 404). The driving itself, the 3D and the sound are js/kartView.js; what lies over the picture while they drive is js/kartHud.js; the maps
   are js/kartMiniMap.js; the look is css/kart.css (every name starts with kt-). This file is everything else: getting ready, the menu, picking a race, the garage, the map, the stamp card, settings, keys, results,
   photos, what to do when the 3D can't run, and keeping what they have done.

   There is no menu before driving: it opens rolling. One thing is on top at a time (SCREENS), each has one amber button, Esc goes back one, and closing the last one drives on from the same spot.

   makeKart(o) -> { close(), busy, root }
   o: { nm (their first name, as it was given), lk() their character, left(why), store: { get() -> object, set(object) }, first: open on the races (left out: yes, until they have raced once), ask: { get(), add(round) } where the questions in the item boxes come from (js/kartAsk.js; left out: the boxes open by themselves), over: the crossing that is on while this page is made (js/crossing.js) or nothing,
        sample: true for the sample student (tests can look inside: window.__kt), view() -> a promise of js/kartView.js or a stand-in (tests), manual: a test calls the pictures itself }
   left why: "" they left. Called once, when the page is already gone. close(): it goes without that. busy: they are in the middle of a race.
   What is kept (o.store): { v: 1, pick, set, best: { harbor: { race, box (a race in which they used an item), trial, lap, medal, ghost }, ..., [activity id]: number }, found: [panel ids], seen: [place ids], met: [activity ids], told: [hint ids], last: { road, against }, n: times opened }.
   Nothing is sent anywhere from here but the answers of an item box, which the Arcade saves with its own (js/kartAsk.js), and no names are kept.
========================================== */
import { ROADS, LOOPS, PLACES, FAIR } from "./kartMap.js?v=1";
import { partPic } from "./kartRoom.js?v=1";
import { BODIES, WHEELS, ENGINES, STATS, EVEN, pointsOf, suits, TINTS, HATS, FLAGS, TRAILS, fit } from "./kartGarage.js?v=2";
import { makeHud, makeTouch, el, icon, clock, nth, score } from "./kartHud.js?v=5";
import { ITEMS, OPENS } from "./kartItems.js?v=3";
import { makeAsk } from "./kartAsk.js?v=1";
import { VIEW, HULL, paintLand, drawRoads, loopPath, pin } from "./kartMiniMap.js?v=1";
const NAME = "Kart Country", SET = { sound: true, music: true, shake: true, help: 1, line: true, auto: true, quality: null, near: false }, LAPS = 3, RIVALS = 5, SVG = "http://www.w3.org/2000/svg", clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
/** The three loops, in words. */
const LOOP = { harbor: ["Easy", "Wide bends by the water, and a long bridge."], pine: ["Medium", "Dirt to slide on, deep woods and a tunnel."], kettle: ["Hard", "Up the mountain, then the leap off the top."] };
/** Who they race. The last one is a time trial. */
const AGAINST = [["0", "Easy drivers"], ["1", "Medium drivers"], ["2", "Hard drivers"], ["trial", "Your own best"]], MEDALS = ["gold", "silver", "bronze"], MEDAL = { gold: "Gold medal", silver: "Silver medal", bronze: "Bronze medal" };
const COLOR = { navy: "Navy", amber: "Amber", coral: "Coral", green: "Green", sky: "Sky", violet: "Violet", cream: "Cream" };
/** What a place on the map is for: its picture, and the word for it. */
const KIND = { jump: ["star", "Jump"], run: ["flag", "Ring run"], bend: ["turn", "Bend to slide round"], speed: ["play", "Speed sign"], drop: ["pin", "Delivery"], bowl: ["stamp", "Bowling"], ball: ["stamp", "Big ball"], start: ["flag", "Race"] };
const TIPS = [[["Space"], "hops. Hold it in a bend to drift, let go for a boost."], [["R"], "puts you back on the road, any time."], [["Space"], "as you leave a ramp does a trick, and a trick is a boost."], [["Esc"], "pauses. The races, the garage and the map are there."], [["M"], "opens the map. Pick a place and drive from there."], [["C"], "moves the camera closer, or back again."]];
const TIPS_TOUCH = ["Hold Drift in a bend, let go for a boost.", "Tap Drift as you leave a ramp: a trick, and a trick is a boost.", "The gas is always on. Slide your left thumb to steer.", "The button at the top right has the races, the garage and the map."];
const KEYS = [[["←", "→"], "Steer"], [["↑"], "Go"], [["↓"], "Brake, then back up"], [["Space"], "Hop. Hold it in a bend to drift, let go for a boost. As you leave a ramp: a trick"], [["R"], "Back on the road"], [["Enter"], "Start what you're at"], [["C"], "Camera closer or back"], [["B"], "Look behind"], [["H"], "Horn"], [["M"], "Map"], [["F"], "Photo"], [["E"], "Use the item you have"], [["Esc"], "Pause"]];
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; }, box = (cls, ...kids) => { const e = el("div", cls); e.append(...kids.filter((q) => q != null)); return e; }, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const list = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x.length < 40))] : []);

/** What was kept, with anything odd put right: it may be old, or somebody else's idea of it. */
export function tidy(q) {
    const s = q && typeof q === "object" ? q : {}, best = {}, set = { ...SET }; if (s.best && typeof s.best === "object") for (const [k, v] of Object.entries(s.best)) { if (LOOPS.includes(k)) { if (v && typeof v === "object") { const r = (best[k] = {}); for (const n of ["race", "box", "trial", "lap"]) if (v[n] > 0 && isFinite(v[n])) r[n] = +v[n]; if (MEDALS.includes(v.medal)) r.medal = v.medal; if (v.ghost && typeof v.ghost === "object") r.ghost = v.ghost; } } else if (k.length < 40 && typeof v === "number" && isFinite(v)) best[k] = v; }
    if (s.set && typeof s.set === "object") { for (const k of ["sound", "music", "shake", "line", "auto", "near"]) if (typeof s.set[k] === "boolean") set[k] = s.set[k]; set.help = s.v >= 2 && !s.set.help ? 0 : 1;   /* before QUEUE 409 it was off to begin with, so an old off says nothing */ set.quality = [0, 1, 2].includes(s.set.quality) ? s.set.quality : null; }
    const l = s.last && typeof s.last === "object" ? s.last : {}; return { v: 2, pick: fit(s.pick && typeof s.pick === "object" ? s.pick : {}), set, best, found: list(s.found), seen: list(s.seen).filter((x) => PLACES.some((p) => p.id === x)), met: list(s.met), told: list(s.told), last: { road: LOOPS.includes(l.road) ? l.road : "harbor", against: AGAINST.some(([a]) => a === l.against) ? l.against : "0" }, n: s.n > 0 ? Math.min(9999, Math.floor(s.n)) : 0 };
}
/** A race's result put into the bests: what got better. */
export function keep(best, road, trial, r) { const b = (best[road] = best[road] || {}), k = trial ? "trial" : r.items ? "box" : "race"; if (r.time > 0 && !(b[k] <= r.time)) { b[k] = r.time; if (r.ghost) b.ghost = r.ghost; } if (r.items) return b; if (r.bestLap > 0 && !(b.lap <= r.bestLap)) b.lap = r.bestLap; if (MEDALS.includes(r.medal) && (!b.medal || MEDALS.indexOf(r.medal) < MEDALS.indexOf(b.medal))) b.medal = r.medal; return b; }

export function makeKart(o) {
    const root = el("div", "kt"), stage = el("div", "kt-stage"), ui = el("div", "kt-ui"), bar = el("div", "kt-bar"), veil = el("div", "kt-veil"), desk = el("div", "kt-desk"), wait = el("div", "kt-wait"), live = el("p", "kt-sr"), less = matchMedia("(prefers-reduced-motion: reduce)"), ends = [], times = new Set();
    root.setAttribute("role", "region"); root.setAttribute("aria-label", NAME); stage.tabIndex = 0; stage.setAttribute("role", "application"); stage.setAttribute("aria-label", "Driving. Steer with the arrow keys, Space hops and drifts, Escape opens the menu."); live.setAttribute("aria-live", "polite"); wait.tabIndex = -1;
    const S = tidy(o.store ? o.store.get() : null), calm = less.matches; S.n++; if (calm) S.set.shake = false;
    let V = null, M = null, opening = 0, stopIt = null, dead = false, driving = false, screen = "", from = "", shut = null, sheet = null, spec = { mode: "roam", at: "paddock" }, H = {}, touch = false, saveT = 0, savedAt = 0, lostN = 0, plainest = false, since = 0, ask0 = 0, ask1 = 0, result = null, resultT = 0, voyage = o.over || null, slowT = 0, sayT = 0, stamps = [], sites = [], woke = false, aim = null;
    const later = (f, ms) => { const id = setTimeout(() => { times.delete(id); if (!dead) f(); }, ms); times.add(id); return id; }, never = (id) => { clearTimeout(id); times.delete(id); }, on = (t, n, f, h) => { t.addEventListener(n, f, h); ends.push(() => t.removeEventListener(n, f, h)); }, tell = (t) => { live.textContent = ""; never(sayT); sayT = later(() => { live.textContent = t; }, 60); };
    /** Kept a moment later, so a busy drive writes at most every two seconds, and always when they go. */
    const write = () => { never(saveT); saveT = 0; savedAt = performance.now(); if (o.store) try { o.store.set(S); } catch (e) { console.warn("Not kept:", e); } }, save = () => { if (!saveT) saveT = later(write, Math.max(300, 2000 - (performance.now() - savedAt))); };
    root.classList.toggle("calm", calm); on(less, "change", () => root.classList.toggle("calm", less.matches));

    const trail = () => (TRAILS.find((q) => q.id === S.pick.trail) || TRAILS[0]).c, hud = makeHud({ calm, trail: trail(), told: S.told, done(id) { S.told.push(id); save(); }, go: () => go(), use: () => use() }), pads = makeTouch({ calm, send: (v) => { if (V && driving) V.touch(v); } });
    const tool = (cls, k, words, fn) => { const b = btn("kt-tool " + cls, null, fn); b.append(icon(k), el("span", null, words)); return b; }, bRace = tool("race", "flag", "Race", () => show("race")), bMenu = tool("menu", "menu", "Menu", () => show("menu")); bMenu.setAttribute("aria-label", "Pause and menu"); bRace.setAttribute("aria-label", "Pick a race"); bar.append(bRace, bMenu);
    ui.append(hud.root, pads.root, bar); root.append(stage, ui, veil, desk, wait, live);

    /* ---------- driving ---------- */
    const roam = () => spec.mode === "roam", drive = () => { driving = true; root.classList.add("drive"); pads.on(touch); stage.focus({ preventScroll: true }); };
    /** Off to somewhere else: a race, or free drive. */
    function play(s) { spec = s; result = null; never(resultT); hide(true); hud.start(roam() ? "" : s.road); root.classList.toggle("racing", !roam()); V.pause(false); V.play(s); mode(); drive(); if (!roam()) { const n = ROADS[s.road].name; hud.say({ t: n, d: s.mode === "trial" ? LAPS + " laps against the clock" : LAPS + " laps, " + (s.rivals + 1) + " karts", p: 3, ms: 2600 }); tell(n + ". " + LAPS + " laps."); } else { tell("Free drive."); free(); } }
    /** So nobody takes the open land for a race they are losing. */
    const free = () => hud.say({ t: "Free drive", d: touch ? "Go anywhere. Tap the flag to race" : "Go anywhere. Press Race, top right, to race", p: 2, ms: 3600, key: "free", mark: "flag" });
    const mode = () => { const s = V.state(); M = s && s.mode; led(); }, led = () => { const a = roam() ? aim : null; hud.mini.aim(a); if (V.aim) V.aim(a); };
    const raced = () => LOOPS.some((id) => own(S.best, id)), race = (road, against = S.last.against) => { if (against !== "trial") warm(); S.last = { road, against }; aim = null; const first = !raced(); save(); const b = (S.best[road] = S.best[road] || {}), trial = against === "trial"; play({ mode: trial ? "trial" : "race", fresh: first && S.set.line, road, laps: LAPS, level: trial ? 0 : +against, rivals: trial ? 0 : RIVALS, ghost: trial ? b.ghost || null : null, best: b, boxes: trial ? "" : quizzed() ? "ask" : "open" }); }, wander = (at = "paddock", spot) => play({ mode: "roam", at, ...(spot ? { spot } : {}) });
    /** They pressed Enter, or tapped, at something: a race's arch opens its race, the rest the free drive starts by itself. */
    const loopAt = (q) => (q ? LOOPS.find((id) => q.road === id || q.id === id || q.id === "race-" + id || q.id === "start-" + id) || "" : "");
    function go() { if (!driving || !roam() || !H.near) return; const id = loopAt(H.near); if (id && H.near.kind !== "bend" && H.near.kind !== "speed") { show("race", id); return; } if (V.go) V.go(); else if (M && M.go) M.go(); stage.focus({ preventScroll: true }); }
    function hear(l) {
        for (const e of l) {
            if (e.t === "place-in" && !e.name) { const p = PLACES.find((q) => q.id === e.id); if (p) e.name = p.t; }
            if (e.t === "find") { if (!S.found.includes(e.id)) { S.found.push(e.id); save(); } } else if (e.t === "place-in") { if (S.seen.includes(e.id)) e.known = true; else { S.seen.push(e.id); save(); } } else if (e.t === "stamp" || e.t === "bank") save();   // the bests are changed in place by the free drive
            if (e.t === "near") meet(e.id); else if (e.t === "begin") { meet(e.id); if (loopAt(e)) show("race", loopAt(e)); } else if (e.t === "jump") { meet(e.id); if (e.record || !(S.best[e.id] >= e.far)) { S.best[e.id] = Math.round(e.far * 10) / 10; save(); } }
            else if (e.t === "end") { const r = e.result || {}; save(); if (e.kind !== "dash" && typeof r.score === "number" && (r.record || !own(S.best, e.id))) { S.best[e.id] = Math.round(r.score * 100) / 100; save(); } }
            else if (e.t === "finish") { result = e.result || H.result || {}; keep(S.best, spec.road, spec.mode === "trial", result); write(); if (asker) asker.hand(); never(resultT); resultT = later(() => { if (driving) show("result"); }, calm ? 900 : 2400); }
            else if (e.t === "box" && e.how === "ask") opened(e); else if (e.t === "got" && e.me) tell(ITEMS[e.item].t + ". " + ITEMS[e.item].d + ".");
            else if (e.t === "final") tell("Final lap."); else if (e.t === "wrong" && e.on) tell("Wrong way.");
        }
        hud.hear(l.filter((e) => !e.known), H, performance.now()); if (spec.fresh && l.some((e) => e.t === "count" && !e.n)) hud.say({ t: "Arrows show the bends", d: "Slow down for a red one", p: 4, ms: 3000, mark: "road" });
        if (aim && H.dots && H.dots[0] && Math.hypot(H.dots[0].x - aim.x, H.dots[0].z - aim.z) < (aim.r || 500)) { aim = null; led(); }
    }
    const meet = (id) => { if (id && !S.met.includes(id) && sites.some((q) => q.id === id)) { S.met.push(id); save(); } };

    /* ---------- item boxes: a question, and the race waits for it (js/kartItems.js, js/kartAsk.js) ---------- */
    let asker = null, asking = false, countT = 0; const quizzed = () => !!o.ask && !(asker && asker.state === "none"), warm = () => { if (!o.ask || dead) return; if (!asker) asker = makeAsk({ get: o.ask.get, add: o.ask.add, host: root }); asker.warm(); };
    /** Through a box: the race holds still. A moment to see it open, then the question. */
    function opened(e) {
        asking = true; driving = false; never(countT); pads.on(false); later(() => {
            if (!V || !asking) return; if (!asker || asker.state !== "on") { asking = false; hud.say({ t: "This box is open", d: "Your questions are still loading", p: 5, ms: 2400, key: "ask", mark: "box" }); V.answer(true); drive(); countIn(); return; }   // not their fault: it opens
            V.pause(true); ui.inert = stage.inert = true; tell("Item box. " + ITEMS[e.item].t + ". Answer the question."); asker.open({ id: e.item, t: ITEMS[e.item].t }, (ok) => {
                if (dead || !V) return; asking = false; ui.inert = stage.inert = false; V.pause(false); V.answer(ok); if (ok === false) hud.say({ t: "Race on", d: "You'll see that one again soon", p: 4, ms: 2200, key: "item" }); drive(); if (document.hidden) show("menu"); else countIn();
            });
        }, calm ? 200 : 420);
    }
    /** 3, 2, 1, on with it: time to find the keys again. A menu opened meanwhile starts it over. */
    function countIn(n = 3) { never(countT); if (!V || !driving || !M || !M.halt) return; const e = { t: "count", n, soft: true }; hud.hear([e], H, performance.now()); V.cue(e); if (n > 0) countT = later(() => countIn(n - 1), 520); else V.go(); }
    function use() { if (!driving || !V || roam() || !H.item || (M && M.halt)) return; if (!V.use()) hud.say({ t: "Nobody ahead to hook on to", d: "It's still yours", p: 3, ms: 1700, key: "item", mark: H.item.id }); }

    /* ---------- one screen at a time ---------- */
    const SCREENS = { menu, race: races, garage, map, card, settings, keys, result: results, photo };
    /** Opens a screen over the driving, or over the screen it came from. Everything but the garage, a photo and the results stops the clock. */
    function show(name, arg) {
        if (dead || !V || asking) return; const was = screen; if (was === name && name !== "race") return; if (name === "race") warm(); never(countT); if (was) leaveScreen(); from = was && was !== name && was !== "photo" ? was : ""; if (name === "menu" || name === "result") from = ""; screen = name; driving = false; pads.on(false); root.classList.remove("drive"); root.dataset.screen = name;
        const turns = name === "garage" || name === "photo"; since = performance.now(); if (!turns) V.pause(name !== "result", name === "result"); const s = SCREENS[name](arg); shut = s.shut || null; sheet = s.e; sheet.classList.add("kt-sheet"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); if (!sheet.hasAttribute("aria-label")) sheet.setAttribute("aria-labelledby", "kt-title"); desk.replaceChildren(sheet); root.classList.toggle("still", !turns && name !== "result"); ui.inert = true; stage.inert = !turns;
        if (turns) { V.pause(false); if (name === "garage") V.garage(true, clear); else V.photo(true); } (s.first || sheet.querySelector(".kt-go") || sheet.querySelector("button")).focus({ preventScroll: true }); if (s.after) s.after();
    }
    function leaveScreen() { const f = shut, n = screen; shut = null; if (f) f(); if (n === "garage") V.garage(false); else if (n === "photo") V.photo(false); sheet = null; screen = ""; }
    /** Takes the screen away. quiet: something else goes on, not this drive. */
    function hide(quiet) { if (!screen) return; const picked = screen === "race"; leaveScreen(); from = ""; desk.replaceChildren(); root.classList.remove("still"); delete root.dataset.screen; ui.inert = stage.inert = false; if (quiet) return; if (result && !roam()) { show("result"); return; } V.pause(false); drive(); countIn(); if (picked && roam()) free(); }   // the race is over: there is nothing to drive on to
    /** Esc, and every Back and Close: one step out. After a race there is nothing to go back to, so that is free drive. */
    function back() { if (!screen) return; if (screen === "result") { wander("paddock"); return; } if (from) { const f = from; from = ""; show(f); return; } hide(); }
    const wide = () => root.clientWidth > root.clientHeight * 1.05;
    /** The top of a screen: its name, and the way back. */
    const head = (words, more) => { const h = el("h2", null, words), x = btn("kt-x", null, back); h.id = "kt-title"; x.append(icon(from ? "back" : "x"), el("span", null, from ? "Back" : "Close")); return box("kt-head", h, more || null, x); };
    const tile = (k, words, fn) => { const b = btn("kt-tile", null, fn); b.append(icon(k), el("b", null, words)); return b; }, plain = (k, words, fn) => { const b = btn("kt-plain", null, fn); b.append(icon(k), el("span", null, words)); return b; };
    /** One of a few, side by side. */
    function choice(label, opts, now, pick, cls = "") { const g = el("div", "kt-choice " + cls), set = (v) => [...g.children].forEach((b) => { const y = b.dataset.v === String(v); b.setAttribute("aria-checked", String(y)); }); g.setAttribute("role", "radiogroup"); g.setAttribute("aria-label", label); for (const [v, t, fill] of opts) { const b = btn("", null, () => { set(v); pick(v); }); b.dataset.v = String(v); b.setAttribute("role", "radio"); if (fill) fill(b); else b.append(el("span", null, t)); g.append(b); } set(now); return g; }

    /* ---------- the menu ---------- */
    function menu() {
        const e = el("section", "kt-menu"), h = el("h2", null, "Paused"), keep = btn("kt-go", null, () => hide()), words = roam() ? "Free drive" : ROADS[spec.road].name + (H.phase === "done" ? "" : ", lap " + Math.max(1, Math.min(H.lap || 1, LAPS)) + " of " + LAPS); h.id = "kt-title"; keep.append(icon(result ? "flag" : "play"), el("span", null, result ? "See results" : "Keep driving"));
        const tiles = roam() ? [tile("flag", "Race", () => show("race")), tile("garage", "Garage", () => show("garage")), tile("map", "Map", () => show("map")), tile("stamp", "Stamp card", () => show("card"))] : [tile("again", "Start over", () => { hide(true); hud.start(spec.road); V.pause(false); V.again(); mode(); drive(); }), tile("flag", "Other races", () => show("race")), tile("road", "Free drive", () => wander("paddock"))];
        const quiet = [touch ? plain("road", "Back on the road", () => { hide(); V.put(); }) : plain("keys", "Keys", () => show("keys")), plain("camera", "Photo", () => show("photo")), plain("gear", "Settings", () => show("settings")), plain("out", "Leave", () => leave())]; e.append(box("kt-title", h, el("p", null, words)), keep, box("kt-tiles n" + tiles.length, ...tiles), box("kt-plains", ...quiet)); return { e, first: keep };
    }

    /* ---------- picking a race: one press on a loop, and they are on its grid ---------- */
    function shape(id, w = 220, h = 132) { const { d, start: [x, y, a] } = loopPath(id, w, h, 13), s = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", `0 0 ${w} ${h}`); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "kt-loop " + ROADS[id].kind); s.innerHTML = `<path class="u" d="${d}"/><path class="r" d="${d}"/><g transform="translate(${x} ${y}) rotate(${a})"><path class="s" d="M0-8V8"/><path class="w" d="M7-5.5 14 0 7 5.5z"/></g>`; return s; }
    const medal = (m, words) => { const s = el("span", "kt-medal " + m); s.append(icon("medal")); if (words) s.append(el("span", null, MEDAL[m])); else { s.setAttribute("role", "img"); s.setAttribute("aria-label", MEDAL[m]); } return s; };
    /** What they drive, and the way to change it: not in the middle of a race. */
    const parts = () => WHEELS.find((q) => q.id === S.pick.wheels).t + ", " + ENGINES.find((q) => q.id === S.pick.engine).t.toLowerCase();
    function yours() { if (!roam() && H.phase !== "done") return null; const b = btn("kt-plain", null, () => show("garage")); b.append(icon("garage"), el("span", null, "Change")); b.setAttribute("aria-label", "Change your kart"); return box("kt-row kt-yours", el("h3", null, "Your kart"), el("p", null, BODIES.find((q) => q.id === S.pick.body).t + ", " + parts().toLowerCase()), b); }
    function races(first) {
        const e = el("section", "kt-races"), cards = el("div", "kt-cards"); let who = S.last.against, focus = null;
        const fill = () => { cards.replaceChildren(...LOOPS.map((id) => { const r = ROADS[id], b = btn("kt-card", null, () => race(id, who)), q = S.best[id] || {}, t = who === "trial" ? q.trial : q.race, [hard, words] = LOOP[id]; const goes = el("span", "kt-start", who === "trial" ? "Drive" : "Race"); goes.append(icon("play")); b.dataset.road = id; b.append(shape(id), box("kt-cw", box("kt-ct", el("b", null, r.name), q.medal ? medal(q.medal) : null), el("p", null, words), box("kt-facts", el("span", null, hard), el("span", null, Math.round(r.len / 62) + " m"), el("span", null, r.kind === "dirt" ? "Dirt" : "Paved")), box("kt-best", el("span", null, t ? "Best " + clock(t) : who === "trial" ? "No time yet" : "Not raced yet"), q.lap ? el("span", null, "Lap " + clock(q.lap)) : null, q.box && who !== "trial" ? el("span", null, "With items " + clock(q.box)) : null)), goes); if (id === (first && LOOPS.includes(first) ? first : S.last.road)) focus = b; return b; })); };
        const about = el("p", "kt-small kt-about"), words = () => { about.textContent = (raced() ? "" : "New here? Start with Harbor Loop and Easy drivers. ") + (who === "trial" ? "No item boxes here: just you and the clock." : (quizzed() && !(o.ask.get().state === "none") ? "A right answer opens an item box. " : "No questions for your class yet, so item boxes open by themselves. ") + AGAINST[+who][1] + " open " + OPENS[+who] + " a race" + ", you can open " + LAPS + ". Medals need a race without items."); };
        fill(); words(); const w = choice("Who you race", AGAINST.map(([v, t]) => [v, t]), who, (v) => { who = v; S.last.against = v; save(); const at = document.activeElement; fill(); if (at) at.focus(); words(); }, "who"); e.append(head("Pick a race"), box("kt-row", el("h3", null, "Against"), w), yours() || "", about, cards); return { e, first: focus };
    }

    /* ---------- the garage: a workshop (js/kartRoom.js). The kart is right there on its turntable, so every pick shows at once, and the parts hang on a board beside it ---------- */
    /** What part of the picture the board leaves free. */
    function clear() { const a = stage.getBoundingClientRect(), b = sheet && sheet.getBoundingClientRect(); return !b ? { x: 0, y: 0, w: a.width, h: a.height } : a.width >= a.height ? { x: 0, y: 0, w: Math.max(80, b.left - a.left), h: a.height } : { x: 0, y: 0, w: a.width, h: Math.max(80, b.top - a.top) }; }
    let shelf = "kart";
    function garage() {
        const e = el("section", "kt-garage kt-side"), body = el("div", "kt-shelf"), done = btn("kt-go", null, back), name = box("kt-named"); done.append(icon("ok"), el("span", null, "Done")); const put = (k, v) => { S.pick = fit({ ...S.pick, [k]: v }); V.dress(S.pick); call(); if (k === "trail") hud.trail(trail()); save(); }, group = (t, ...kids) => box("kt-group", el("h3", null, t), ...kids);
        /** The plate by the turntable: what this kart is. */
        const call = () => { name.replaceChildren(el("b", null, BODIES.find((q) => q.id === S.pick.body).t), el("span", null, parts())); }; call(); name.setAttribute("aria-hidden", "true"); stage.append(name);
        // what the kart is good at: ten steps each, 5 is even. A pick shows what it gave and what it took
        const feel = el("div", "kt-feel"), fits = el("p", "kt-fits"), signed = (n) => (n > 0 ? "+" : "\u2212") + Math.abs(n), rows = STATS.map(([k, t]) => { const n = el("b"), by = el("em"), bar = box("kt-track"); for (let i = 0; i < 10; i++) bar.append(el("i")); feel.append(box("kt-bar1", el("span", null, t), bar, n, by)); return [k, bar, n, by]; });
        const feels = (was) => { const p = pointsOf(S.pick), on = suits(S.pick); rows.forEach(([k, bar, n, by]) => { [...bar.children].forEach((q, i) => q.classList.toggle("on", i < p[k])); n.textContent = String(p[k]); const d = was ? p[k] - was[k] : 0; by.textContent = d ? signed(d) : ""; by.className = d > 0 ? "up" : d < 0 ? "down" : ""; }); fits.textContent = on ? "Best on " + ROADS[on].name : "Good on every road"; };
        /** One kind of part: its name, what it is like, and the points it gives and takes. */
        const part = (label, k, list, kind) => choice(label, list.map((q) => [q.id, q.t, (b) => { const g = Object.entries(q.pts), pic = el("i", "kt-pic"); partPic(pic, kind, q.id, S.pick.tint); b.append(pic, box("kt-tag", el("b", null, q.t), g.length ? "" : el("span", null, q.d), box("kt-pts", ...g.sort((a, c) => c[1] - a[1]).map(([s, n]) => el("i", n > 0 ? "up" : "down", signed(n) + " " + STATS.find((x) => x[0] === s)[2]))))); b.title = q.d; }]), S.pick[k], (v) => { const was = pointsOf(S.pick); put(k, v); feels(was); const p = pointsOf(S.pick); tell(STATS.filter(([s]) => p[s] !== was[s]).map(([s, t]) => t + " " + p[s]).join(", ") || "No change"); }, "bodies"), shelfOf = (...a) => [part(...a), box("kt-stats", feel)];
        const swatch = (c, t) => (b) => { b.style.setProperty("--c", c); b.setAttribute("aria-label", t); b.title = t; b.append(el("i")); };
        const SHELVES = {
            kart: () => shelfOf("Kart", "body", BODIES, 0), tires: () => shelfOf("Tires", "wheels", WHEELS, 1), engine: () => shelfOf("Engine", "engine", ENGINES, 2),
            looks: () => { const n = el("b", null, String(S.pick.number)), step = (d) => { const v = ((S.pick.number - 1 + d + 12) % 12) + 1; put("number", v); n.textContent = String(v); }, a = btn("kt-step", null, () => step(-1)), c = btn("kt-step", null, () => step(1)); a.append(icon("back")); c.append(icon("back")); c.classList.add("on"); a.setAttribute("aria-label", "Number down"); c.setAttribute("aria-label", "Number up"); n.setAttribute("role", "status"); return [group("Color", choice("Color", TINTS.map((t) => [t, COLOR[t], swatch(HULL[t], COLOR[t])]), S.pick.tint, (v) => put("tint", v), "dots")), group("Number", box("kt-num", a, n, c)), group("Drift sparks and boost", choice("Drift sparks and boost", TRAILS.map((q) => [q.id, q.t, swatch(q.c, q.t)]), S.pick.trail, (v) => put("trail", v), "dots")), group("Flag", choice("Flag", FLAGS.map((q) => [q.id, q.t]), S.pick.flag, (v) => put("flag", v))), group("Helmet", choice("Helmet", HATS.map((q) => [q.id, q.t.replace(/^No helmet: .*/, "Your own hat")]), S.pick.hat, (v) => put("hat", v)))]; },
        }, fill = () => { body.replaceChildren(...SHELVES[shelf]()); e.dataset.shelf = shelf; feels(); }, tabs = choice("What to change", [["kart", "Kart", "kart"], ["tires", "Tires", "tire"], ["engine", "Engine", "engine"], ["looks", "Looks", "paint"]].map(([v, t, k]) => [v, t, (b) => b.append(icon(k), el("span", null, t))]), shelf, (v) => { shelf = v; fill(); body.scrollTop = 0; if (V.face) V.face(v === "engine"); }, "tabs");
        fill(); if (shelf === "engine") later(() => { if (screen === "garage" && V.face) V.face(true); }, 60); e.append(head("Garage"), tabs, body, box("kt-foot", fits, done)); return { e, first: body.querySelector("[aria-checked=true]"), shut: () => name.remove() };
    }

    /* ---------- the map ---------- */
    function map() {
        const e = el("section", "kt-mapx"), m = el("div", "kt-map"), c = el("canvas"), note = el("div", "kt-note"), pins = []; c.setAttribute("aria-hidden", "true"); m.append(c); let me = null, picked = null, gone = false; note.setAttribute("role", "status");
        const at = (b, x, z) => { const [l, t] = pin(x, z); b.style.left = l * 100 + "%"; b.style.top = t * 100 + "%"; }, k = V.state().k, dirs = (q) => Math.round(Math.hypot(q.x - k.x, q.z - k.z) / 62);
        function paint() { if (gone) return; const r = c.getBoundingClientRect(), D = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * D); if (!W) return; c.width = W; c.height = Math.round((W * VIEW.h) / VIEW.w); paintLand().then((land) => { if (gone) return; const g = c.getContext("2d"), s = W / VIEW.w; g.drawImage(land, 0, 0, c.width, c.height); trees(g, s); drawRoads(g, s); }); }
        const goThere = (q) => { aim = null; if (PLACES.includes(q)) wander(q.id); else wander(q.id, q.id); }, way = (q) => { aim = { x: q.x, z: q.z, r: q.kind ? 420 : q.r * 0.6 }; hide(true); V.pause(false); mode(); drive(); hud.say({ t: "Follow the big arrow", d: "The place is on your small map too", p: 3, ms: 2800, key: "free", mark: "pin" }); };
        function tellOf(q, known) {
            picked = q; pins.forEach(([b, p]) => b.setAttribute("aria-pressed", String(p === q))); const site = !!q.kind, [, kind] = KIND[q.kind] || [], own2 = S.best[q.id], b = own2 && typeof own2 === "object" ? own2.race : own2, kids = [el("h3", null, known ? q.t || q.name : "Not seen yet"), el("p", null, known ? (site ? kind + (b != null ? ". Your best: " + bestOf(q, b) : "") : placeWords(q)) + "." : "Something is there. Drive by and it goes on your map."), el("p", "kt-small", dirs(q) + " m from you")];
            const arch = q.kind === "start", a = known ? btn("kt-go", null, () => (arch ? show("race", q.id) : goThere(q))) : null, w = btn(known ? "kt-btn" : "kt-go", "Show the way", () => way(q)); if (a) { a.append(el("span", null, arch ? "Race here" : "Drive from here")); } note.replaceChildren(...kids, box("kt-acts", a, w)); note.classList.add("on");
        }
        for (const q of sites) if (S.met.includes(q.id) && KIND[q.kind]) { const b = btn("kt-spot", null, () => tellOf(q, true)); b.append(icon(KIND[q.kind][0])); b.setAttribute("aria-label", q.name + ", " + KIND[q.kind][1]); at(b, q.x, q.z); m.append(b); pins.push([b, q]); }
        for (const q of PLACES) { const known = S.seen.includes(q.id) || q.id === "paddock", b = btn("kt-pin" + (known ? "" : " new"), known ? q.t : "?", () => tellOf(q, known)); if (!known) b.setAttribute("aria-label", "A place you haven't seen yet"); at(b, q.x, q.z); m.append(b); pins.push([b, q]); }
        { const f = el("span", "kt-fair", "Fairwinds"); at(f, FAIR.x, FAIR.z + 250); if (wide()) m.append(f); me = document.createElementNS(SVG, "svg"); me.setAttribute("viewBox", "0 0 24 24"); me.setAttribute("class", "kt-me"); me.setAttribute("aria-hidden", "true"); me.innerHTML = "<path d='M12 2.5 19.5 21 12 17 4.5 21z'/>"; at(me, k.x, k.z); me.style.rotate = Math.round(180 - (k.yaw * 180) / Math.PI) + "deg"; m.append(me); }
        const here = PLACES.find((q) => Math.hypot(q.x - k.x, q.z - k.z) < q.r); note.append(el("h3", null, here ? "You're at " + here.t.replace(/^The /, "the ") : "You're the white arrow"), el("p", null, "Pick a place to drive from there. The question marks are places you haven't seen."), el("p", "kt-small", S.met.length ? S.met.length + " of " + sites.length + " things to do are on your map." : "What you drive past goes on the map."));
        /** The names step aside for the pictures of what there is to do, and for each other. */
        function settle() { const b = m.getBoundingClientRect(), X = (q) => pin(q.x, q.z)[0] * b.width, Y = (q) => pin(q.x, q.z)[1] * b.height, taken = pins.filter(([e2]) => !e2.classList.contains("kt-pin") || e2.classList.contains("new")).map(([, q]) => [X(q), Y(q), 15, 15]); taken.push([X(k), Y(k), 14, 14]); for (const [e2, q] of pins) { if (!e2.classList.contains("kt-pin") || e2.classList.contains("new")) continue; const w = e2.offsetWidth / 2, x = X(q), y = Y(q); let best = [0, 0], bad = 1e9; for (const dy of [0, -20, 20, -32, 32, -46, 46]) for (const dx of [0, -26, 26, -48, 48]) { const cx = x + dx, cy = y + dy; let n = Math.abs(dx) * 0.5 + Math.abs(dy) + (cx - w < 0 || cx + w > b.width ? 4000 : 0); for (const [a, c2, u, v] of taken) n += Math.max(0, w + u - 6 - Math.abs(cx - a)) * Math.max(0, 9 + v - Math.abs(cy - c2)); if (n < bad) { bad = n; best = [dx, dy]; } } e2.style.margin = best[1] + "px 0 0 " + best[0] + "px"; taken.push([x + best[0], y + best[1], w - 6, 9]); } }
        /** They lie close together on a phone: a tap means the nearest one. */
        m.addEventListener("click", (e2) => { if (!e2.detail) return; e2.stopPropagation(); let best = null, bd = 48; for (const [b] of pins) { const r = b.getBoundingClientRect(), label = b.classList.contains("kt-pin") && !b.classList.contains("new"), d = Math.hypot(label ? Math.max(0, r.left - e2.clientX, e2.clientX - r.right) : e2.clientX - (r.left + r.right) / 2, e2.clientY - (r.top + r.bottom) / 2) - (label ? 4 : 0); if (d < bd) { bd = d; best = b; } } if (best) { best.onclick(); best.focus({ preventScroll: true }); } }, true);
        e.append(head("Map"), box("kt-two", m, note)); const ro = new ResizeObserver(() => { paint(); settle(); }); return { e, first: pins.length ? pins[pins.findIndex(([, q]) => q === (here || PLACES[0]))][0] : null, after() { ro.observe(m); void picked; }, shut() { gone = true; ro.disconnect(); } };
    }
    const placeWords = (q) => ({ paddock: "Where the karts live, and where the Harbor Loop starts", beach: "Dunes, a long straight and the way to the bridge", yard: "Boats on blocks, crates and barrels", pitch: "One very big ball and two goals", windmill: "The mill on the cliff, and the way up to it", kettle: "The mountain with a road to the top", woods: "Tall pines on a long ridge", cove: "Quiet water and lanterns" }[q.id] || "A good place to drive"), bestOf = (q, v) => score(v, { jump: "m", start: "s", run: "s", speed: "mph", drop: "of 5", bowl: "pins", ball: "goals" }[q.kind] || "");
    /** The very trees that stand there, as soft dabs. Drawn only when the land has been dressed. */
    let woods = null; function trees(g, s) { if (!woods) return; g.save(); g.scale(s, s); g.translate(-VIEW.x, -VIEW.z); g.fillStyle = "rgba(34,74,52,.55)"; g.beginPath(); for (const t of woods) { if (t.kind === "shrub" || t.kind === "flower") continue; g.moveTo(t.x + 75, t.z); g.arc(t.x, t.z, 75, 0, 6.3); } g.fill(); g.restore(); }

    /* ---------- the stamp card ---------- */
    function card() {
        const e = el("section", "kt-stamps"), l = stamps, n = l.filter((q) => q.got >= q.of).length, all = H.panels || 0, found = Math.max(S.found.length, H.found || 0), grid = el("ul", "kt-slots"); for (const q of l) { const li = el("li", q.got >= q.of ? "yes" : ""), ring = el("i"); if (q.got >= q.of) ring.append(icon("stamp")); else ring.append(el("b", null, String(q.got || 0)), el("small", null, "of " + q.of)); li.append(ring, el("span", null, q.t)); grid.append(li); }
        const p = el("ul", "kt-panels"); for (let i = 0; i < all; i++) p.append(el("li", i < found ? "yes" : "")); p.setAttribute("aria-hidden", "true");
        const paper = box("kt-paper", box("kt-ptop", el("b", null, NAME), el("span", null, l.length ? n + " of " + l.length + " stamps" : "")), l.length ? grid : el("p", null, "Your stamps show here in free drive."), all ? box("kt-pfoot", box("", el("b", null, "Painted panels"), el("span", null, found + " of " + all + " found")), p) : null); e.append(head("Stamp card"), paper); return { e, first: e.querySelector(".kt-x") };
    }

    /* ---------- settings and keys ---------- */
    function settings() {
        const e = el("section", "kt-set"), l = el("div", "kt-rows"), put = (k, v) => { S.set[k] = v; V.set({ [k]: v }); save(); }, row = (k, t, d, num) => { const b = btn("kt-switch", null, () => { const v = !S.set[k]; put(k, num ? +v : v); b.setAttribute("aria-checked", String(v)); }); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(!!S.set[k])); b.append(box("", el("b", null, t), el("span", null, d)), el("i")); l.append(b); };
        row("sound", "Sound", "Engines, tires, splashes"); row("music", "Music", "Plays quietly under the engines"); row("help", "Steering help", "Follows the bends with you and slows for them", true); row("line", "Arrows on the road", "At bends, red at the sharp ones"); row("auto", "Keeps going by itself", "Two keys at a time are enough"); row("near", "Camera close behind", "C changes it while you drive"); if (!calm) row("shake", "Camera shake", "On bumps and hard landings");
        const q = box("kt-group", el("h3", null, "How detailed the picture is"), choice("How detailed the picture is", [["null", "Auto"], ["0", "High"], ["1", "Medium"], ["2", "Low"]], String(S.set.quality), (v) => put("quality", v === "null" ? null : +v)), el("p", "kt-small", "Auto finds what runs smoothly on this computer.")); e.append(head("Settings"), l, q); return { e, first: l.firstChild };
    }
    function keys() { const e = el("section", "kt-keys"), l = el("dl"); for (const [ks, t] of KEYS) { const dt = el("dt"); ks.forEach((x) => dt.append(el("kbd", null, x))); l.append(box("", dt, el("dd", null, t))); } e.append(head("Keys"), l, el("p", "kt-small", "W A S D steer too, and Shift does what Space does. A game controller works as well.")); return { e, first: e.querySelector(".kt-x") }; }

    /* ---------- after a race ---------- */
    function results() {
        const r = result || {}, b = S.best[spec.road] || {}, trial = spec.mode === "trial", e = el("section", "kt-result kt-side"), h = el("h2"), next = LOOPS[(LOOPS.indexOf(spec.road) + 1) % 3]; h.id = "kt-title"; if (!trial && r.place) h.append(el("b", null, String(r.place)), el("sup", null, nth(r.place)), el("span", null, "of " + (H.of || RIVALS + 1))); else h.append(el("b", "t", clock(r.time)));
        const row = (t, v, star) => { const q = box("kt-fact", el("span", null, t), el("b", null, v)); if (star) q.append(icon("star")); return q; }, facts = box("kt-factl", trial ? null : row("Time", clock(r.time), !((r.items ? b.box : b.race) < r.time)), row("Best lap", clock(r.bestLap), !r.items && !(b.lap < r.bestLap)), r.items ? row("Items used", String(r.items)) : null, ...(trial && Array.isArray(r.laps) ? r.laps.map((v, i) => row("Lap " + (i + 1), clock(v))) : []));
        const ahead = nextWords(r.next, b, trial), a = btn("kt-go", null, () => again()), up = !trial && r.place === 1 && +S.last.against < 2 ? String(+S.last.against + 1) : "", n = btn("kt-btn", null, () => (up ? race(spec.road, up) : race(next, S.last.against))), g = btn("kt-btn", null, () => show("garage")), f = btn("kt-btn", null, () => wander("paddock")); a.append(icon("again"), el("span", null, "Again")); n.append(el("span", null, up ? "Try " + AGAINST[+up][1] : "Next: " + ROADS[next].name)); g.append(el("span", null, "Change kart")); f.append(el("span", null, "Free drive"));
        const order = !trial && H.order && H.order.length > 1 ? el("ol", "kt-order") : null; if (order) H.order.forEach((q, i) => { const li = el("li", q.me ? "me" : ""), c = el("i"); c.style.setProperty("--c", HULL[q.tint] || "#fff"); li.append(el("b", null, String(i + 1)), c, el("span", null, q.me ? o.nm || "You" : q.name), el("em", null, q.gap ? "+" + q.gap.toFixed(1) : "")); order.append(li); });
        e.append(box("kt-title", el("p", null, ROADS[spec.road].name + (trial ? ", time trial" : "")), h), r.medal && MEDAL[r.medal] ? medal(r.medal, true) : "", facts, ahead ? el("p", "kt-ahead", ahead) : "", order || "", box("kt-acts", a, n, g, f)); tell((trial || !r.place ? "Finished in " : "You finished " + r.place + nth(r.place) + ", in ") + clock(r.time) + "."); return { e, first: a };
    }
    const again = () => { hide(true); result = null; hud.start(spec.road); if (spec.mode === "trial" && S.best[spec.road] && S.best[spec.road].ghost !== spec.ghost) { race(spec.road, "trial"); return; } V.pause(false); V.again(); mode(); drive(); };
    /** What is just ahead of them to beat, in words: what the race says, or their own best. */
    function nextWords(n, b, trial) { if (typeof n === "string") return n; if (n && typeof n === "object") { const w = n.t || n.words; if (w) return w; if (n.name && n.gap != null) return n.name + " was " + n.gap.toFixed(2) + " s ahead."; if (n.medal && n.time) return MEDAL[n.medal] + ": " + clock(n.time) + "."; } const k = trial ? b.trial : result && result.items ? b.box : b.race; return result && k && result.time > k + 0.005 ? "Your best is " + clock(k) + "." : ""; }

    /* ---------- a photo ---------- */
    function photo() {
        const e = el("section", "kt-photo"), a = btn("kt-go", null, take), x = btn("kt-btn", "Back", back), w = el("p", "kt-small", "Drag to look round"); e.setAttribute("aria-label", "Photo"); w.setAttribute("role", "status"); a.append(icon("save"), el("span", null, "Save picture")); e.append(a, x, w);
        async function take() { a.disabled = true; try { const f = await V.snap(); if (!f) throw new Error("no picture"); const u = URL.createObjectURL(f), l = el("a"); l.href = u; l.download = "kart-country.jpg"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); w.textContent = "Saved to your downloads"; } catch { w.textContent = "That didn't work. Try once more."; } a.disabled = false; } return { e, first: a };
    }
    /** The garage and photos: a drag turns the picture, a wheel or two fingers bring it closer. */
    { const at = new Map(); let span = 0; const turning = () => V && (screen === "garage" || screen === "photo"), far = () => { const [a, b] = [...at.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
        on(stage, "pointerdown", (e) => { if (!turning()) return; at.set(e.pointerId, [e.clientX, e.clientY]); try { stage.setPointerCapture(e.pointerId); } catch { /* fine */ } span = at.size === 2 ? far() : 0; }); on(stage, "pointermove", (e) => { const p = at.get(e.pointerId); if (!p || !turning()) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (at.size === 2) { const f = far(); if (span) V.zoom(span / f); span = f; } else V.turn(-dx * 0.008, dy * 0.6); });
        for (const n of ["pointerup", "pointercancel"]) on(stage, n, (e) => { at.delete(e.pointerId); span = 0; }); on(stage, "wheel", (e) => { if (turning()) { e.preventDefault(); V.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0012)); } }, { passive: false }); }

    /* ---------- keys: while they drive, js/kartKeys.js hears them. With a screen up they are the screen's ---------- */
    /** The nearest button that way. */
    function step(dx, dy) {
        const a = document.activeElement, l = [...sheet.querySelectorAll("button:not(:disabled)")].filter((b) => b.offsetWidth); if (!l.length) return; if (!l.includes(a)) { l[0].focus(); return; } const r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let best = null, bd = 1e9;
        for (const b of l) { if (b === a) continue; const q = b.getBoundingClientRect(), ox = dx ? (dx > 0 ? q.left - r.right : r.left - q.right) : Math.max(0, q.left - x, x - q.right), oy = dy ? (dy > 0 ? q.top - r.bottom : r.top - q.bottom) : Math.max(0, q.top - y, y - q.bottom), on = dx ? ox : oy, off = dx ? oy : ox; if (on < -6) continue; const d = Math.max(0, on) + off * 3.2; if (d < bd) { bd = d; best = b; } } if (best) best.focus();
    }
    on(document, "keydown", (e) => {
        if (dead || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, hit = (f) => { e.preventDefault(); e.stopPropagation(); if (!e.repeat) f(); }; if (!woke && V) { woke = true; V.unlock && V.unlock(); } if (!screen) {
            if (!driving) return; if (touch && /^(Arrow|[wasd ]$)/i.test(k)) hands(false); if (/^(Arrow|[wasd]$)/i.test(k) && bar.contains(document.activeElement)) stage.focus({ preventScroll: true });   // Tab is right beside A and Q: back to the wheel
            if (k === "Tab" && Math.abs(H.speed || 0) > 3) e.preventDefault(); return;
        }
        if (/^(Arrow| $|Enter$)/.test(k) && (screen === "result" ? e.repeat || performance.now() - since < 700 : e.repeat && !/^Arrow/.test(k))) { e.preventDefault(); e.stopPropagation(); return; }   // still held from the last bend: it presses nothing here
        if (k === "Escape") return hit(back); if ((k === "p" || k === "P") && screen === "menu") return hit(() => hide()); if ((k === "m" || k === "M") && screen === "map") return hit(back); if ((k === "f" || k === "F") && screen === "photo") return hit(back);
        const w = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (w && screen === "photo") { e.preventDefault(); V.turn(-w[0] * 0.09, -w[1] * 14); return; } if (w) { e.preventDefault(); e.stopPropagation(); step(...w); return; }
        if (k === "Tab") { const l = [...sheet.querySelectorAll("button:not(:disabled)")].filter((b) => b.offsetWidth), i = l.indexOf(document.activeElement); if (!l.length) return; if (e.shiftKey ? i <= 0 : i === l.length - 1 || i < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } }
    });
    /** What js/kartKeys.js can't do by itself. */
    const KEY = { pause: () => show("menu"), map: () => show(roam() ? "map" : "menu"), photo: () => show("photo"), go, use };
    /** Fingers or keys: the buttons on the picture come with the first touch and go with the first key. */
    function hands(yes) { if (yes === touch) return; touch = yes; root.classList.toggle("touch", yes); hud.touch(yes); if (driving) pads.on(yes); hud.size(); }
    on(root, "pointerdown", (e) => { if (!woke && V && V.unlock) { woke = true; V.unlock(); } if (e.pointerType === "touch") hands(true); }, { capture: true, passive: true });
    on(document, "visibilitychange", () => { if (document.hidden) { write(); if (driving && H.phase !== "done") show("menu"); } }); on(window, "pagehide", write); on(window, "resize", () => hud.size()); on(root, "contextmenu", (e) => { if (touch) e.preventDefault(); });

    /* ---------- getting ready: the land as a map, being painted, and its roads drawn as far as the work has come ---------- */
    let chart = null, road = null, share = 0, shown = 0, rafW = 0, wWords = null;
    function waiting() {
        const c = (chart = el("canvas")), r = (road = el("canvas")), pic = box("kt-chart", c, r), h = el("h1", null, NAME), tip = el("p", "kt-tip"), i = S.n - 1; wWords = el("p", "kt-now", "Getting the land ready"); wWords.setAttribute("role", "status"); if (touch) tip.textContent = TIPS_TOUCH[i % TIPS_TOUCH.length]; else { const [ks, t] = TIPS[i % TIPS.length]; tip.append(...ks.map((x) => el("kbd", null, x)), " " + t); }
        const out = btn("kt-btn", "Leave", () => leave()); wait.replaceChildren(box("kt-waitc", h, pic, wWords, tip), out); wait.hidden = false; wait.className = "kt-wait"; root.classList.remove("ready"); share = shown = 0;
        paintLand(undefined, (pic2, part) => { if (dead || chart !== c) return; if (c.width !== pic2.width) { c.width = pic2.width; c.height = pic2.height; } const y = c.height * part; c.getContext("2d").drawImage(pic2, 0, 0, c.width, y, 0, 0, c.width, y); }).then(() => { if (!dead && chart === c) roads(); }).catch(() => { /* only plainer */ });
    }
    /** The three loops, drawn as far as the work is done and never further. */
    function roads() {
        if (dead || !road) return; if (shown !== share || !shown) { shown = calm ? share : shown + (share - shown) * 0.08; if (share - shown < 0.004) shown = share; const D = Math.min(2, devicePixelRatio || 1), W = Math.round((road.clientWidth || 400) * D); if (road.width !== W) { road.width = W; road.height = Math.round((W * VIEW.h) / VIEW.w); } const g = road.getContext("2d"), s = W / VIEW.w; g.clearRect(0, 0, W, road.height); g.lineCap = g.lineJoin = "round"; let left = shown * LOOPS.reduce((a, id) => a + ROADS[id].len, 0);
            for (const id of LOOPS) { const r = ROADS[id], n = Math.min(left, r.len); left -= n; if (n < 200) break; g.beginPath(); for (let a = 0; a <= n; a += 160) { const [x, z] = r.at(a), X = (x - VIEW.x) * s, Y = (z - VIEW.z) * s; if (a) g.lineTo(X, Y); else g.moveTo(X, Y); } g.lineWidth = 900 * s; g.strokeStyle = "rgba(8,27,69,.75)"; g.stroke(); g.lineWidth = 560 * s; g.strokeStyle = r.kind === "dirt" ? "#E2AF74" : "#FFF3D8"; g.stroke(); } } rafW = requestAnimationFrame(roads);
    }
    const waited = () => { never(slowT); cancelAnimationFrame(rafW); road = chart = null; };
    let can = null; const webgl = () => { if (can) return true; try { const g = document.createElement("canvas").getContext("webgl2"), x = g && g.getExtension("WEBGL_lose_context"); can = !!g; if (x) x.loseContext(); } catch { can = false; } return can; }, ashore = () => { const c = voyage; voyage = null; if (c) c.end(); };
    /** The way in, and in again after something stopped. */
    async function open() {
        const mine = ++opening, going = () => !dead && mine === opening; waiting(); if (voyage && !voyage.riding) ashore(); wait.focus({ preventScroll: true }); if (!webgl()) { stopped("none"); return; } slowT = later(() => { if (wWords) wWords.textContent = "Still going. The first time takes the longest"; }, 15000);
        let m = null; try { m = await (o.view ? o.view() : import("./kartView.js?v=5")); } catch (e) { console.warn("The driving didn't load:", e); } if (!going()) return; if (!m) { stopped("net"); return; }
        if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load("800 40px 'Bricolage Grotesque'"), document.fonts.load("700 30px 'Instrument Sans'")]), new Promise((r) => later(r, 1500))]).catch(() => {}); if (!going()) return; if (voyage && voyage.up) await voyage.up(); if (!going()) return;   // the signs are painted with them
        import("./kartFun.js?v=1").then((f) => { sites = [...(f.SITES || []).filter((q) => KIND[q.kind]), ...LOOPS.map((id) => { const [x, z] = ROADS[id].at(0); return { id, name: ROADS[id].name, kind: "start", x, z }; })]; }).catch(() => {}); spec = { mode: "roam", at: "paddock" };
        try {
            const got = await m.openKart(stage, { look: o.lk ? o.lk() : null, name: o.nm || "", pick: S.pick, set: { ...S.set }, calm, start: spec, saved: { found: [...S.found], best: S.best }, manual: !!o.manual, ...(voyage && voyage.breathe ? { breathe: voyage.breathe } : {}), thin: plainest, held(f) { if (going()) stopIt = f; else f(); },
                on: { step(words, part) { if (!going()) return; if (typeof part === "number") share = clamp(part, share, 1); if (words && wWords) wWords.textContent = words; }, hud(h) { if (!going()) return; H = h; if (h.stamps && h.stamps.length) stamps = h.stamps; hud.set(h, performance.now()); }, ev(l) { if (going() && l.length) hear(l); }, key(k, v) { if (going() && driving && KEY[k]) KEY[k](v); }, set(v) { Object.assign(S.set, v); save(); }, ready() {}, lost(why) { if (going()) { V = M = null; stopped(why); } } } });
            if (!going()) { got.end(); return; } stopIt = null; V = got; if (voyage) { await voyage.land(); if (!going()) return; } ashore();
        } catch (e) { if (!going()) return; stopIt = null; console.warn("The driving didn't open:", e); stopped(e && e.message === "lost" ? "lost" : "open"); return; }
        if (o.sample) window.__kt = { V, S, get H() { return H; }, get screen() { return screen; }, get driving() { return driving; }, show, race, hud, spec: () => spec }; share = 1; root.classList.add("ready"); hud.size(); hud.start(""); mode(); waited(); if (calm) wait.hidden = true; else { wait.classList.add("bye"); later(() => { wait.hidden = true; }, 620); }
        const look = V.state && document.hidden; drive(); hud.touch(touch); tell(NAME + ". You're driving. Escape opens the menu."); if (look) show("menu"); else if (o.first != null ? o.first : !raced()) show("race");   // the first time: a race to pick, not an open field
        save();
        import("./kartThings.js?v=1").then(async ({ dress }) => { const { open: land } = await import("./kartMap.js?v=1"); woods = dress(land()).trees; }).catch(() => {});
    }
    /** The 3D can't run, or stopped: what happened, and two ways on. Never a dead end. */
    const WHY = { none: ["This computer can't draw it", "Kart Country is in 3D, and the browser on this computer can't show that.", "Try anyway"], net: ["It didn't load", "Check the wifi and try again.", "Try again"], open: ["It didn't open", "Something went wrong while the land was being made. A second try often works.", "Try again"], lost: ["The picture stopped", "The computer needed its graphics for something else. What you did is kept.", "Drive on"], slow: ["It runs slowly here", "This computer is having a hard time with the 3D. Closing other tabs helps. What you did is kept.", "Drive on anyway"] };
    function stopped(why) {
        opening++; waited(); V = M = null; stopIt = null; driving = asking = false; if (asker) asker.away(); shut && shut(); shut = null; screen = from = ""; sheet = null; desk.replaceChildren(); root.classList.remove("drive", "still", "ready", "racing"); delete root.dataset.screen; ui.inert = stage.inert = false; pads.on(false); ashore(); if (why === "lost" && lostN++ < 1) { open(); return; }
        const [t, d, b] = WHY[why] || WHY.open, h = el("h1", null, t), a = btn("kt-go", null, () => { if (why === "slow") plainest = true; open(); }), x = btn("kt-btn", "Back to the fair", () => leave()); a.append(icon("again"), el("span", null, b)); const c = box("kt-stop", h, el("p", null, d), box("kt-acts", a, x)); c.setAttribute("role", "alert"); wait.className = "kt-wait"; wait.replaceChildren(c); wait.hidden = false; a.focus({ preventScroll: true });
    }
    function leave() { if (dead) return; off(); if (o.left) o.left(""); }
    function off() { write(); dead = true; opening++; ashore(); waited(); times.forEach(clearTimeout); times.clear(); ends.forEach((f) => f()); ends.length = 0; if (asker) asker.end(); hud.end(); if (shut) shut(); if (V) { V.end(); V = null; } else if (stopIt) stopIt(); if (window.__kt) delete window.__kt; root.remove(); document.body.classList.remove("kt-on"); }

    document.body.classList.add("kt-on"); document.body.append(root); hands(matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches); open();
    return { close() { if (!dead) off(); }, /** In the middle of a race: whoever wants them out waits a little, but not for a paused one, and never more than two and a half minutes. */
        get busy() { if (dead || !V || roam() || (screen && !asking) || !(H.phase === "go" || H.phase === "count")) { ask0 = 0; return false; } const now = performance.now(); if (!ask0 || now - ask1 > 6000) ask0 = now; ask1 = now; return now - ask0 < 150000; }, root };
}
