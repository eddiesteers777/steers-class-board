/* ==========================================
   Anchor Board — the Student hub's main lobby, the page round the room (Dec 23 2026). Eddie: "as soon as they click on it, it goes straight
   into the 3D world ... a main lobby room and then everything disperses from there ... here's the agenda and what we're doing today, like
   right in their face ... a way for them to verify that they've seen it ... it's controlled by the teacher".

   makeLobby(ctx) -> { sync(), note(title, words), leaving(words, id), close(), still(yes) (the harbor map lies over it) }
   ctx.now() -> what to show: { nm, per, pet, ag (the week, functions-hub/lobby.js agendaOf, or null), day "YYYY-MM-DD", seen (the week they answered for),
        live: { go: "Join live notes", t: "Live notes are open", self: true for the bell ringer they start themselves } | null, bell: how that went, once it is done, todo: "2 to do", steps: how many My Path steps their teacher sent are left, path: does this class have a My Path (its ferry), town: can they walk about outside,
        doors: { ward, ferry, arcade: "" or why it is closed },
        gw: game work they haven't finished { w: { id, s, gs, n }, r, wait: everything else waits until they do } | null, gwSay: a line on it for today's box ("" when there is none), after: the reason a door gives while it waits for that }
   ctx.pick(id)  they went through a door: "ward" "work" "ferry" "arcade", or "town": out on the square, to walk
   ctx.map()     the map table (Dec 27, QUEUE 414; there when now().map says so)
   ctx.play(g)   a game on the game work card
   ctx.join()    the one big button (Join, or Start the bell ringer)      ctx.seen(h)  they answered the question for week h      ctx.out()  Not you?
   ctx.from  the door they come in by, "" if none: read once. The doors stand in the order of the wall itself (js/townMap.js BAYS).

   One set of words and buttons. First it shows as a plain page, so nobody waits for the 3D; when the room (js/lobbyRoom.js) is up the same buttons lie
   over its doors. Game work (Dec 25 2026, QUEUE 391) has the page to itself: its card is the first thing they see, on the plain page, and the room isn't made until they go
   on to it, so a class starts sooner. Simple view stays on the plain page, and so does a device that can't do 3D. The room is let go before anything else opens.
   In the room they are on foot (Dec 24 2026, QUEUE 385; Eddie: "I want the main lobby area that they start in to be walkable"): arrow keys, a drag, a tap on the floor, or the pad on a
   touch screen. A door, the desk or the board can still be tapped from anywhere, so a class starts just as fast. The buttons over the doors are there for the keyboard and for screen
   readers; a finger or a mouse goes through them to the room, which knows what was tapped.
========================================== */
import * as Q from "./lobbyCore.js?v=1";
import * as C3 from "./char3d.js?v=4";
import { pic } from "./crossing.js?v=23";
import { workCard, topic } from "./gameWorkCard.js?v=8";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const ICON = {
    arcade: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 14h.01"/>', work: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>',
    ferry: '<path d="M3 14h18l-2.5 5h-13zM6 14V7h9l2 7M6 10h10M2.5 21.5c1.6 0 1.6-1 3.2-1s1.6 1 3.2 1 1.6-1 3.2-1 1.6 1 3.2 1 1.6-1 3.2-1 1.6 1 3.2 1"/>', ward: '<path d="M8 3.5 4 5.8 2.5 10l3.3 1.4V20.5h12.4v-9.1l3.3-1.4L20 5.8l-4-2.3a4 4 0 0 1-8 0z"/>',
    map: '<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    art: '<path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.6-2.2-.5-1.4.3-2.8 1.9-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><path d="M7.5 12h.01M9.5 7.8h.01M14.5 7.8h.01"/>',
    walk: '<circle cx="13" cy="4" r="1.8"/><path d="M12.5 8.5 10 14l3 3 1 5M10 14l-2 7M12.5 8.5 8.5 10 7.5 13.5M12.5 8.5l2.5 3.5 3 1"/>', lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
};
const icon = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };
export const DOORS = [["ward", "Wardrobe", "Your character, colors and Store", "#A98BFF"], ["work", "My work", "Assignments and tests", "#46D08A"], ["ferry", "My Path", "Take the ferry to your lighthouse", "#3FD6C8"], ["arcade", "Arcade", "Games for what you're learning", "#F2B33D"]];
const nameOf = (id) => (id === "map" ? "The harbor map" : DOORS.find((d) => d[0] === id)[1]);
const PLAIN = "anchor-lobby-plain", REST = "anchor-lobby-slow", REST_MS = 3 * 864e5;
const mem = { get(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }, set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* only for this visit */ } } };
const can3d = () => C3.can() && !(Date.now() - (+mem.get(REST) || 0) < REST_MS);

export function makeLobby(ctx) {
    const body = document.body, root = el("div", "hl lb"), stage = el("div", "lb-stage"), ui = el("div", "hl-ui lb-ui"), top = el("div", "hl-top"), tools = el("div", "hl-tools"), scroll = el("div", "lb-in"), live = el("p", "hl-sr"), cover = el("div", "lb-cover");
    root.setAttribute("role", "region"); root.setAttribute("aria-label", "Main lobby"); live.setAttribute("aria-live", "polite"); cover.setAttribute("role", "status"); cover.hidden = true; stage.setAttribute("aria-hidden", "true");
    const brand = el("div", "hl-brand"), logo = el("img"), bw = el("div"), who = el("span"); logo.src = "brand/logo.svg"; logo.alt = ""; bw.append(el("h1", null, "Main lobby"), who); brand.append(logo, bw);
    const plainB = btn("hl-tool", "", () => { const on = !plain; plain = on; mem.set(PLAIN, on ? "1" : ""); if (!on) { mem.set(REST, ""); if (!C3.can()) { plain = true; toast("The 3D lobby can't open on this device", "Everything is on this page."); } } if (plain) drop(); else raise(); paint(); say(plain ? "Simple view" : "Opening the 3D lobby"); });
    const outB = btn("hl-tool", "Not you?", () => ctx.out()); const townB = btn("hl-tool", null, () => open("town")); townB.append(el("span", "lb-far", "Walk around town"), el("span", "lb-near", "Town")); townB.setAttribute("aria-label", "Walk around town"); const gwB = btn("hl-tool lb-gwb", null, () => toWork()); tools.append(gwB, townB, plainB); if (ctx.out) tools.append(outB); top.append(brand, tools);
    const note = el("div", "hl-note hl-pop off"), nb = el("b"), ns = el("span"), np = el("p"); note.setAttribute("role", "status"); np.append(nb, ns); note.append(np);
    const week = el("section", "lb-week"), ask = el("section", "lb-ask"), work = el("div", "lb-work"), join = btn("lb-go", null, () => { if (!join.disabled) { join.disabled = true; ctx.join().finally(() => { join.disabled = false; }); } }), jt = el("span"), doors = el("nav", "lb-doors"), back = btn("hl-tool lb-back", "Back to the lobby", () => turn("room"));
    week.setAttribute("aria-label", "This week"); doors.setAttribute("aria-label", "Doors"); ask.setAttribute("aria-labelledby", "lb-q"); join.append(icon("go"), jt);
    const peek = btn("hl-tool lb-peek", null, () => { roaming = false; whole = false; paint(); if (room && up) place(); }); peek.append(icon("cal"), el("span", null, "Week and doors"));
    const roam = btn("lb-roam", null, () => walked()); roam.append(icon("walk"), el("span", null, "Walk around the lobby")); scroll.append(week, ask, join, work, roam, doors, peek);   // a phone: the sheet goes down and the walking pad comes up
    // on foot: what is in front of them, how to get about, and the walking pad for a finger
    const prompt = btn("hl-prompt hl-pop off", null, () => { if (near) step(near); }), pw = el("span"), pb = el("b"), ps = el("span"), tip = el("ul", "hl-tip hl-pop off"), pad = el("div", "hl-pad"), nub = el("i"); pw.append(pb, ps); prompt.append(el("kbd", null, "E"), pw); prompt.inert = true; pad.append(nub); pad.setAttribute("aria-hidden", "true"); ui.append(top, note, scroll, back, tip, pad, prompt); root.append(stage, ui, cover, live);

    let now = ctx.now(), today = Q.todayAt(now.ag, now.day), plain = !!mem.get(PLAIN) || !can3d(), room = null, up = false, dead = false, mode = "room", want = "", done = "", peekWk = false, touched = 0, making = 0, whole = false, near = "", roaming = false, began = false, wrong = new Set(), sig = "";
    const less = matchMedia("(prefers-reduced-motion: reduce)"), tall = matchMedia("(max-aspect-ratio:1/1), (max-width:44em)"), ends = [], on = (t, n, f, o) => { t.addEventListener(n, f, o); ends.push(() => t.removeEventListener(n, f, o)); };
    let saying = 0; const say = (t) => { clearTimeout(saying); live.textContent = ""; saying = setTimeout(() => { live.textContent = t; }, 40); };
    /** Has this student still to answer for the week on the board? */
    const due = () => !!now.ag && now.seen !== now.ag.h && done !== now.ag.h;
    /** Where the lobby is when nothing else is asked of them: their game work while it isn't finished, else the room. */
    const base = () => (now.gw ? "work" : "room"), aside = () => !!now.gw && (mode === "work" || mode === "ask");   // aside: no room behind it
    const toWork = () => { if (!now.gw) return; if (due()) { want = ""; turn("ask"); } else turn("work"); };

    /* ---------- a word from the page: a door closed, or why one is ---------- */
    let toasting = 0; function toast(t, s) { nb.textContent = t; ns.textContent = s || ""; note.classList.remove("off"); clearTimeout(toasting); toasting = setTimeout(() => note.classList.add("off"), 6500); }

    /* ---------- the words and the buttons ---------- */
    const gwLine = () => { const p = el("p", "lb-bell"); p.append(icon("check"), el("span", null, now.gwSay)); return p; };
    /** Their game work: the card, My work beside it, and what is left: closed until they finish, or one tap away. */
    function workEl() {
        const g = now.gw, foot = el("div", "lb-rest"), mine = btn("lb-door", null, () => open("work")), w = el("span"), left = g.w.n - g.r; mine.style.setProperty("--c", "#46D08A"); w.append(el("b", null, "My work"), el("small", null, now.todo || "Assignments and tests")); mine.append(icon("work"), w);
        const waits = [["arcade", "the Arcade"], ["ferry", "My Path"], ["ward", "the Wardrobe"]].filter(([id]) => now.doors[id] === now.after && (id !== "ferry" || now.path)).map((x) => x[1]), x = el("span"), rest = g.wait ? el("div", "lb-door shut") : btn("lb-door", null, () => turn("room")); foot.append(mine); rest.style.setProperty("--c", "#F2B33D");
        x.append(el("b", null, g.wait ? "Everything else" : "The main lobby"), el("small", null, g.wait ? waits.join(", ").replace(/, ([^,]*)$/, " and $1").replace(/^t/, "T") + (waits.length > 1 ? " open" : " opens") + " when you get " + left + " more right" : "Every other door is there")); rest.append(icon(g.wait ? "lock" : "walk"), x); if (!g.wait || waits.length) foot.append(rest);
        const out = [foot]; if (g.wait && now.steps && !now.doors.ferry) { const b = btn("lb-door", null, () => open("ferry")), y = el("span"); b.style.setProperty("--c", "#54C8FF"); y.append(el("b", null, "My Path"), el("small", null, now.steps + (now.steps === 1 ? " step" : " steps") + " from your teacher")); b.append(icon("ferry"), y); mine.after(b); foot.classList.add("three"); }   // steps their teacher sent never wait
        if (g.wait && now.ag) { const b = btn("lb-more", null, () => { peekWk = !peekWk; paint(); if (peekWk) week.scrollIntoView({ block: "nearest", behavior: less.matches ? "auto" : "smooth" }); }); b.append(icon("cal"), el("span", null, peekWk ? "Hide the week" : "See the week")); b.setAttribute("aria-expanded", String(peekWk)); out.push(b); }   // the room is a tap away when nothing waits; here the week opens under the card
        return [workCard({ w: g.w, r: g.r, quiet: !!now.live, play: (id) => { if (!dead) ctx.play(id); } }), ...out];
    }
    function weekEl() {
        const ag = now.ag, out = []; if (!ag) { const p = el("div", "lb-today"); p.append(el("h2", null, "Welcome in"), el("p", null, "Your teacher hasn't posted this week yet.")); if (now.gwSay) p.append(gwLine()); return [p]; }
        const d = ag.days[today], ul = el("ul", "lb-wk"), hd = el("p", "hl-tag", "This week, " + Q.weekWords(ag));
        ag.days.forEach((x, i) => { const li = el("li", (i === today ? "on" : i < today ? "past" : "") + (x.off ? " none" : "")); li.append(el("b", null, x.d), el("span", null, x.l)); if (x.tag) li.append(el("span", "lb-tag", x.tag)); if (i === today) li.setAttribute("aria-current", "date"); ul.append(li); });
        const w = el("div", "lb-wkb"); w.append(hd, ul); out.push(w);
        if (d) { const t = el("div", "lb-today"); t.append(el("p", "hl-tag", "Today, " + Q.fullDay(d.d)), el("h2", null, d.off ? "No school today" : d.lt || d.l)); if (!d.off && d.steps.length) { const ol = el("ol"); d.steps.forEach((s) => ol.append(el("li", null, s))); t.append(ol); } if (!d.off && d.note) t.append(el("p", "lb-note", d.note)); if (now.bell) { const p = el("p", "lb-bell"); p.append(icon("check"), el("span", null, now.bell)); t.append(p); } if (now.gwSay) t.append(gwLine()); out.push(t); }
        const more = btn("lb-more", null, () => { whole = !whole; paint(); }); more.append(icon("cal"), el("span", null, whole ? "Hide the week" : "See the whole week")); more.setAttribute("aria-expanded", String(whole)); out.push(more); return out;
    }
    function askEl() {
        const q = Q.question(now.ag, today), h = el("h2", null, q.q), row = el("div", q.days ? "lb-days" : "lb-picks"), say1 = el("p", "lb-said", q.tip); h.id = "lb-q"; say1.setAttribute("role", "status");
        q.picks.forEach((p) => { const b = btn(null, p.t, () => {
            if (b.disabled) return; if (!p.ok) { wrong.add(p.t); b.disabled = true; b.classList.add("no"); say1.textContent = "Not " + p.say + ". Check the board and try again."; root.classList.remove("nope"); void ask.offsetWidth; root.classList.add("nope"); return; }
            [...row.children].forEach((x) => { x.disabled = true; }); b.classList.add("yes"); b.prepend(icon("check")); say1.textContent = now.gw ? "That's it." : q.picks.length > 1 ? "That's it. The doors are open." : "The doors are open."; done = now.ag.h; ctx.seen(done); const go = want; want = ""; setTimeout(() => { if (dead) return; turn(base()); if (go) setTimeout(() => open(go), room && up && !less.matches ? 700 : 0); }, 750);
        }); if (q.days) b.setAttribute("aria-label", p.say); if (wrong.has(p.t)) { b.disabled = true; b.classList.add("no"); } row.append(b); });
        return [el("p", "hl-tag", "New this week"), h, say1, row];
    }
    const D = {}; for (const [id, t, s, c] of DOORS) { const b = btn("lb-door", null, () => open(id)), w = el("span"), sm = el("small"); b.style.setProperty("--c", c); w.append(el("b", null, t), sm); b.append(icon(id), w); D[id] = { b, sm, s, ic: id }; doors.append(b); }
    const artB = btn("lb-door", null, () => { if (now.doors.art) { toast("The Art Studio is closed", now.doors.art); return; } ctx.pick("art"); }), artS = el("small"); { const w = el("span"); w.append(el("b", null, "Art Studio"), artS); artB.style.setProperty("--c", "#FF7FA8"); artB.append(icon("art"), w); doors.append(artB); }   // Dec 27, QUEUE 412: only on the simple page. In the 3D town it is the easel on the seaside walk
    const mapB = btn("lb-door lb-map", null, () => open("map")); { const w = el("span"); w.append(el("b", null, "Harbor map"), el("small", null, "See it all and pick where to go")); mapB.style.setProperty("--c", "#54C8FF"); mapB.append(icon("map"), w); doors.append(mapB); }   // Dec 27, QUEUE 414: the map table in the middle of the room (js/lobbyTable.js), and a button on the simple page
    const boardB = btn("lb-board", null, () => turn("board")); boardB.setAttribute("aria-label", "See the week up close"); doors.append(boardB);
    function paint() {
        const shut = now.doors; who.textContent = [now.nm, now.per ? now.per + " period" : ""].filter(Boolean).join(", "); root.classList.toggle("three", up && !plain); root.classList.toggle("flat", !(up && !plain)); root.dataset.mode = mode; root.classList.toggle("whole", whole || (peekWk && mode === "work")); root.classList.toggle("peekwk", peekWk); root.classList.toggle("live", !!now.live); root.classList.toggle("calm", less.matches); root.classList.toggle("roaming", roaming && mode === "room"); root.classList.toggle("docked", !(up && !plain && mode === "room"));
        plainB.textContent = plain ? "3D lobby" : "Simple view"; plainB.hidden = plain && !C3.can(); townB.hidden = plain || !now.town || aside(); if (aside()) plainB.hidden = true; gwB.hidden = !now.gw || aside(); if (now.gw) gwB.replaceChildren(el("span", "lb-far", "Game work, "), el("span", null, now.gw.r + " of " + now.gw.w.n)), gwB.setAttribute("aria-label", "Game work, " + now.gw.r + " of " + now.gw.w.n + " right"); week.replaceChildren(...weekEl());
        const a = mode === "ask" && due(), key = a ? now.ag.h + ":" + today : ""; ask.hidden = !a && !(mode === "ask"); if (mode === "ask" && a && ask.dataset.k !== key) { ask.dataset.k = key; ask.replaceChildren(...askEl()); }
        join.hidden = !now.live || (now.live.self && mode === "ask"); if (now.live) { jt.textContent = now.live.go; join.setAttribute("aria-label", now.live.go + ". " + now.live.t + "."); }
        work.hidden = mode !== "work"; const wk = mode === "work" && now.gw ? JSON.stringify([now.gw, now.todo, now.steps, now.doors, peekWk, !!now.live]) : ""; if (work.dataset.k !== wk) { const had = work.contains(document.activeElement); work.dataset.k = wk; work.replaceChildren(...(wk ? workEl() : [])); if (had && wk) work.querySelector("h2").focus({ preventScroll: true }); }
        doors.hidden = mode !== "room"; back.hidden = !(mode === "board" && up && !plain); boardB.hidden = !now.ag; mapB.hidden = !now.map;
        for (const id in D) { const d = D[id], why = shut[id] || ""; d.b.hidden = id === "ferry" && !now.path; d.b.classList.toggle("shut", !!why); d.b.setAttribute("aria-disabled", String(!!why)); const k = why ? "lock" : id; if (d.ic !== k) { d.ic = k; d.b.firstChild.replaceWith(icon(k)); } d.sm.textContent = why ? (why === now.after ? "After your game work" : "Closed for now") : id === "work" && now.todo ? now.todo : d.s; }
        artB.hidden = up && !plain; artB.classList.toggle("shut", !!now.doors.art); artB.setAttribute("aria-disabled", String(!!now.doors.art)); artS.textContent = now.doors.art ? (now.doors.art === now.after ? "After your game work" : "Closed for now") : "Draw and paint";
        lay(); showNear();
    }
    /** In the room, the buttons lie right over the doors and the board. */
    function lay() {
        const over = up && !plain && room && !tall.matches; root.classList.toggle("over", !!over); for (const id in D) D[id].b.style.cssText = "--c:" + DOORS.find((d) => d[0] === id)[3]; boardB.style.cssText = ""; mapB.style.cssText = "--c:#54C8FF"; if (!over || mode !== "room" || room.moving) return;
        const at = room.spots(), W = stage.clientWidth, H = stage.clientHeight, put = (b, r) => { if (!r) { Object.assign(b.style, { left: "50%", top: "50%", width: "1px", height: "1px" }); return; } const x = Math.max(0, r[0] * W), y = Math.max(64, r[1] * H), x2 = Math.min(W, r[2] * W), y2 = Math.min(H, r[3] * H); Object.assign(b.style, { left: x + "px", top: y + "px", width: x2 - x + "px", height: y2 - y + "px" }); };
        for (const id in D) put(D[id].b, at[id]); put(boardB, at.board); put(mapB, at.map);
    }

    /* ---------- the room ---------- */
    const VIEW = () => { const t = tall.matches, W = stage.clientWidth || 1, H = stage.clientHeight || 1; if (t) { const ph = mode === "ask" || mode === "board"; return ph ? { x: 0, y: 190, z: 190, pitch: 0.02, fov: 76, off: [0, 0.29] } : { z: 262, fov: 74, off: [0, roaming ? 0 : 0.17] }; }
        if (mode === "ask") return { x: 0, y: 214, z: -88 + Math.max(0, 1.6 - W / H) * 260, fov: 47, off: [0.165, -0.035] }; if (mode === "board") return { x: 0, y: 214, z: -96 + Math.max(0, 1.5 - W / H) * 220, fov: 49, off: [0, 0] }; return { z: 262, fov: Math.min(88, 66 * Math.max(1, 1.72 / (W / H))) }; };
    let cv = null, ro = null, came = ctx.from || ""; const fit = () => { if (!room || !up) return; room.size(stage.clientWidth, stage.clientHeight, window.devicePixelRatio || 1); place(true); lay(); }, /** Shown something, or on foot where they were. */ place = (at) => (mode === "room" ? room.roam(VIEW(), at) : room.look(VIEW(), at));
    async function raise() {
        if (room || dead || plain || aside()) return; const my = ++making; root.classList.add("making");
        try {
            const [m] = await Promise.all([import("./lobbyRoom.js?v=26"), document.fonts ? Promise.all(["800 40px 'Bricolage Grotesque'", "700 40px 'Bricolage Grotesque'", "600 40px 'Instrument Sans'"].map((f) => document.fonts.load(f).catch(() => 0))) : 0]); if (dead || my !== making || plain) return;
            cv = el("canvas", "lb-c"); const r = await m.openLobby(cv, { agenda: Q.boardOf(now.ag, today), shut: now.doors, from: came, live: now.live ? now.live.t : "", todo: now.todo || "", path: now.path, map: !!now.map, pet: now.pet || "", calm: less.matches, rest: () => new Promise((ok) => setTimeout(ok, 0)), stepped: (q) => { near = q ? q.id : ""; showNear(); }, use: step, moved: walked,
                gone(why) { if (dead) return; room = null; up = false; if (cv) cv.remove(); if (why === "slow") { mem.set(REST, String(Date.now())); plain = true; toast("The 3D lobby runs slowly here", "This is the simple view. Everything is on it."); } else plain = true; paint(); } });
            if (dead || my !== making || plain) { r.end(); return; } room = r; stage.replaceChildren(cv); room.size(stage.clientWidth, stage.clientHeight, window.devicePixelRatio || 1); place(true); room.shot(); if (hushed) room.sleep(true); window.__lobby = room;
            swap();
        } catch (e) { if (dead || my !== making) return; console.warn("The 3D lobby didn't open:", e); room = null; up = false; root.classList.remove("making"); plain = true; paint(); }
    }
    /** The plain page gives way to the room, but never under a finger: someone in the middle of the question finishes it first. */
    function swap() { if (dead || !room || up) return; if (mode === "ask" && Date.now() - touched < 6000 && touched) { setTimeout(swap, 1000); return; } up = true; root.classList.remove("making"); fit(); paint(); if (came && room.enter && mode === "room" && !less.matches) { const c = came; room.enter(c); settle(); } came = ""; }
    /* ---------- on foot ---------- */
    /** What E, or a tap on a door, the desk or the board does. */
    function step(id) { if (id === "board") { if (now.ag) turn("board"); } else open(id); }
    /** The words over what is in front of them. */
    function showNear() {
        const on = !!near && up && !plain && mode === "room" && !(near === "board" && !now.ag) && !(tall.matches && !roaming), d = DOORS.find((q) => q[0] === near); root.classList.toggle("near", on); prompt.classList.toggle("off", !on); prompt.inert = !on; const f = up && !plain && mode === "room" && !began && !(tall.matches && !roaming); tip.classList.toggle("off", !f); if (!on) return;
        const why = d && now.doors[near]; pb.textContent = near === "map" ? "Harbor map" : d ? d[1] : "This week"; ps.textContent = near === "map" ? "Pick where to go" : why ? (why === now.after ? "After your game work" : "Closed for now") : !d ? "See it up close" : near === "work" ? now.todo || "Assignments and tests" : near === "ferry" ? "Take the ferry" : "Go in"; prompt.style.setProperty("--c", why ? "#7F93B5" : d ? d[3] : "#F2B33D"); prompt.setAttribute("aria-label", pb.textContent + ". " + ps.textContent);
    }
    /** Their first step: on a phone the sheet makes room for the walking pad, and how to get about has been read. */
    function walked() { if (!roaming) { roaming = true; if (tall.matches && mode === "room") { paint(); if (room && up) place(); } else root.classList.add("roaming"); } if (!began) setTimeout(() => { began = true; if (!dead) showNear(); }, 2600); }
    const hands = (t) => { root.classList.toggle("touch", t); tip.replaceChildren(...(t ? [["Pad", "Walk"], ["Drag", "Look"], ["Tap", "Go there"]] : [["Arrow keys", "Walk"], ["Drag", "Look"], ["Click", "Go there"], ["E", "Step up"]]).map(([a, b]) => { const li = el("li"); li.append(el("kbd", null, a), el("span", null, b)); return li; })); };
    hands(matchMedia("(pointer: coarse)").matches); on(window, "pointerdown", (e) => { if (e.pointerType === "touch" && !root.classList.contains("touch")) hands(true); }, true);   // a Chromebook with a touch screen gets the pad at the first touch
    on(window, "keydown", (e) => { if (root.classList.contains("touch") && !matchMedia("(pointer: coarse)").matches && /^(Arrow|Key[WASDE]$)/.test(e.code)) hands(false); });
    let pid = null; const letGo = () => { pid = null; nub.style.transform = ""; if (room) room.stick(0, 0); }, padMove = (e) => { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } nub.style.transform = "translate(" + x * R * 0.55 + "px," + y * R * 0.55 + "px)"; const z = (v) => (Math.abs(v) < 0.14 ? 0 : v); if (room) room.stick(z(x), z(y)); };
    pad.addEventListener("pointerdown", (e) => { if (pid !== null) return; pid = e.pointerId; try { pad.setPointerCapture(pid); } catch (q) { /* fine */ } padMove(e); }); pad.addEventListener("pointermove", (e) => { if (e.pointerId === pid) padMove(e); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) pad.addEventListener(n, (e) => { if (e.pointerId === pid) letGo(); }); on(window, "blur", letGo);
    let was = false; const watch = setInterval(() => { if (!room || !up) return; const m = room.moving; if (m === was) return; was = m; root.classList.toggle("moving", m); if (!m) lay(); }, 120); ends.push(() => clearInterval(watch));

    /** The buttons lie on the doors again once the room stands still. */
    const settle = () => { const t = setInterval(() => { if (dead || !room || !room.moving) { clearInterval(t); if (!dead) lay(); } }, 60); };
    function drop() { making++; up = false; near = ""; root.classList.remove("making"); if (room) { room.end(); room = null; } if (cv) { cv.remove(); cv = null; } }
    function turn(m) {
        if (dead) return; mode = m; if (aside()) drop(); else if (!room && !root.classList.contains("making")) raise(); paint(); if (m === "work") ui.scrollTop = 0; if (room && !up) swap(); if (room && up) { place(); settle(); }
        const f = m === "ask" ? ask.querySelector("button:not(:disabled)") : m === "board" ? back : m === "work" ? work.querySelector("h2") : null; if (f && (document.activeElement !== document.body || (m === "board" && !root.classList.contains("touch")))) f.focus({ preventScroll: true }); if (m === "room") say("Main lobby. " + DOORS.filter((d) => d[0] !== "ferry" || now.path).map((d) => d[1] + (now.doors[d[0]] ? ", closed" : "")).join(". ") + "."); if (m === "board" && now.ag) say(week.textContent); if (m === "work" && now.gw) say("From your teacher. " + topic(now.gw.w.s) + ". " + now.gw.r + " of " + now.gw.w.n + " right.");
    }
    /** A door was tapped. */
    function open(id) {
        if (dead || root.classList.contains("going")) return; const why = id === "town" ? "" : now.doors[id]; if (why) { toast(nameOf(id) + " is closed", why); say(nameOf(id) + " is closed. " + why); return; }
        if (id !== "work" && due()) { want = id; turn("ask"); return; } if (id === "map") { ctx.map(); return; }
        root.classList.add("going"); const pass = () => { if (!dead) ctx.pick(id); }; const by = id === "town" ? "ferry" : id; if (!room || !up || less.matches || (by === "ferry" && !now.path)) { pass(); return; } setTimeout(() => root.classList.add("fade"), 820); room.through(by, pass);   // out to the square: by the door that looks at the harbor
    }

    function sync() {
        if (dead) return; const was = now; now = ctx.now(); today = Q.todayAt(now.ag, now.day); const s = JSON.stringify([now.doors, now.live, now.bell, now.todo, now.steps, now.path, now.map, now.town, now.ag && now.ag.h, now.day, now.seen, now.nm, now.gw, now.gwSay]); if (s === sig) return; const first = !sig; sig = s;
        if ((now.path !== was.path || !!now.map !== !!was.map) && room) { const p = plain; drop(); plain = p; raise(); }   // the wall itself changes: the room is made again
        else if (room) room.set({ agenda: Q.boardOf(now.ag, today), shut: now.doors, live: now.live ? now.live.t : "", todo: now.todo || "" });
        const g = now.gw, g0 = was.gw; if (first) mode = due() && (!now.live || now.live.self) ? "ask" : due() ? "room" : base(); else if ((mode === "ask" && !due()) || (mode === "work" && !g)) mode = base(); else if (g && mode !== "ask" && mode !== "work" && !due() && (!g0 || g0.w.id !== g.w.id || (g.wait && !g0.wait))) mode = "work";   // game work that has just come, or that everything now waits for
        if (first && mode === "work") came = ""; if (aside()) { if (room || making) drop(); } else if (!first && !room && !root.classList.contains("making")) raise(); paint(); if (!first && mode !== root.dataset.was && room && up) place(); root.dataset.was = mode;
        if (!first && now.live && !was.live) say(now.live.t + ". " + now.live.go + " is at the bottom.");
    }
    function close() { if (dead) return; dead = true; clearTimeout(toasting); if (ro) ro.disconnect(); ends.forEach((f) => f()); drop(); root.remove(); if (!document.querySelector("body>.hl:not(.lb)")) body.classList.remove("hl-on"); if (window.__lobby) window.__lobby = null; }
    /** The way out is loading: the room goes now (one 3D scene at a time), and a quiet card stays until the next page is up, with a picture of where they are going (id: the door). -> a function that takes it away */
    function leaving(words, id) { pic(cover, id); cover.replaceChildren(el("i", "hb-spin"), el("p", null, words)); cover.hidden = false; root.classList.add("covered"); ui.inert = true; drop(); return () => { root.classList.add("bye"); setTimeout(close, less.matches ? 0 : 240); }; }

    /** The harbor map lies over it (js/harborMap.js): the room rests, and nothing here takes a tap or a key. */
    let hushed = false; function still(yes) { if (dead || hushed === yes) return; hushed = yes; root.inert = yes; if (room) room.sleep(yes); if (!yes) { fit(); if (up && !plain) stage.focus({ preventScroll: true }); if (!root.contains(document.activeElement) && !mapB.hidden) mapB.focus({ preventScroll: true }); } }
    const born = Date.now(); on(root, "click", (e) => { if (e.isTrusted && Date.now() - born < 450 && tools.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } }, true);   // the second half of a double click on the last page's Leave lands on nothing
    on(root, "pointerdown", () => { touched = Date.now(); }, true); on(root, "keydown", () => { touched = Date.now(); }); on(window, "keydown", (e) => { if (e.key === "Escape" && mode === "board" && !root.classList.contains("covered")) turn("room"); }); on(window, "resize", fit); on(tall, "change", () => { fit(); paint(); }); on(less, "change", () => paint());
    if (window.ResizeObserver) { ro = new ResizeObserver(() => fit()); ro.observe(stage); }
    body.append(root); body.classList.add("hl-on"); sync(); window.scrollTo(0, 0); requestAnimationFrame(() => root.classList.add("ready")); if (!plain) raise();
    return { sync, note: toast, leaving, close, still, get plain() { return plain; } };
}
