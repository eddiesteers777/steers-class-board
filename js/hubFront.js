/* ==========================================
   Anchor Board — the Student hub's front page (Dec 26 2026, QUEUE 400). Eddie: "just the normal student hub ... where they just can click certain games and they just play those games ... I want that to be like the main thing
   they go to. Like it be the default." Everything is a tap from here and nothing has to be walked to; no 3D is loaded for it. The main lobby they walk in (js/lobbyPage.js) is only for a class whose teacher has the whole town open.

   makeFront(ctx) -> what js/lobbyPage.js makeLobby gives (sync(), note(title, words), leaving(words, id), close(), plain), and root: js/hub.js puts it on the page under the student's name.
   ctx: as makeLobby's (now(), pick(id), play(g), join(), seen(h)), and now() also gives
     area     which part of the 3D world the class has: "" none, "arc" "pk" "fr" one place only, "go" quick travel (functions-hub/lobby.js areaOf)
     places   [{ id: "arc" | "pk" | "fr", t, d, shut: "" or why it is closed }] where they can go in 3D
     games    [{ id, t, d, hot }] to play right from here, or null while the page is still asking what the class is on
     stats    a line for My stats
   ctx.map()      the harbor map, when now() says map
   ctx.go(id)     to one of the places      ctx.start(g)   one of the games      ctx.pick("arcade")   the Arcade's whole page      ctx.pick("stats")
   What the week, the question and today's plan are comes from js/lobbyCore.js, the same as in the lobby. My work never waits for the question.
========================================== */
import * as Q from "./lobbyCore.js?v=1";
import { pic } from "./crossing.js?v=23";
import { workCard, artOf } from "./gameWorkCard.js?v=8";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const ICON = {
    work: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>', arcade: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 14h.01"/>', ferry: '<path d="M9 21h6M10 21l.8-11h2.4l.8 11M10.5 10V6.5L12 4l1.5 2.5V10M4 7.5l3.4.9M20 7.5l-3.4.9"/>',
    ward: '<path d="M8 3.5 4 5.8 2.5 10l3.3 1.4V20.5h12.4v-9.1l3.3-1.4L20 5.8l-4-2.3a4 4 0 0 1-8 0z"/>', stats: '<path d="M4 20h16M7 16v-5M12 16V6M17 16V9"/>', lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    map: '<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    art: '<path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.6-2.2-.5-1.4.3-2.8 1.9-2.8H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><path d="M7.500 12h.01M9.500 7.800h.01M14.500 7.800h.01"/>',
    walk: '<circle cx="13" cy="4" r="1.8"/><path d="M12.5 8.5 10 14l3 3 1 5M10 14l-2 7M12.5 8.5 8.5 10 7.5 13.5M12.5 8.5l2.5 3.5 3 1"/>', grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
};
const icon = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };
const card = (id) => new URL("../art/harbor/card-" + id + ".webp?v=1", import.meta.url).href;
export const TILES = 9;   // as many games as stand here; the last tile opens all of them

export function makeFront(ctx) {
    const root = el("div", "hf"), live = el("p", "hf-sr"), note = el("div", "hf-note"), nb = el("b"), ns = el("span"), join = btn("hf-join", null, () => { if (join.disabled) return; join.disabled = true; Promise.resolve(ctx.join()).finally(() => { join.disabled = false; }); }), jt = el("span"), js = el("small"), days = el("section", "hf-week"), ask = el("section", "hf-ask"), doors = el("nav", "hf-doors"), main = el("div", "hf-main"), less = matchMedia("(prefers-reduced-motion: reduce)");
    live.setAttribute("aria-live", "polite"); note.setAttribute("role", "status"); note.hidden = true; note.append(nb, ns); days.setAttribute("aria-label", "This week"); ask.setAttribute("aria-labelledby", "hf-q"); doors.setAttribute("aria-label", "Your things"); { const w = el("span"); w.append(jt, js); join.append(w, icon("go")); }
    root.append(note, join, ask, days, doors, main, live);
    let now = ctx.now(), today = Q.todayAt(now.ag, now.day), dead = false, done = "", want = null, sig = "", asked = "", wrong = new Set(), toasting = 0;
    const say = (t) => { live.textContent = ""; setTimeout(() => { live.textContent = t; }, 40); }, due = () => !!now.ag && now.seen !== now.ag.h && done !== now.ag.h;
    function toast(t, s) { nb.textContent = t; ns.textContent = s || ""; note.hidden = false; clearTimeout(toasting); toasting = setTimeout(() => { note.hidden = true; }, 7500); }
    /** Everything but My work waits for the week's question. f: what they tapped, done once they have answered. */
    const after = (f) => { if (dead) return; if (!due()) { f(); return; } want = f; ask.classList.remove("nudge"); void ask.offsetWidth; ask.classList.add("nudge"); ask.scrollIntoView({ block: "center", behavior: less.matches ? "auto" : "smooth" }); say("First, " + ask.querySelector("h2").textContent); };
    const shutSays = (t, why) => { toast(t + " is closed", why); say(t + " is closed. " + why); };

    /* ---------- the week, and today ---------- */
    function weekEl() {
        const ag = now.ag, extra = [now.bell, now.gwSay].filter(Boolean).map((x) => { const p = el("p", "hf-did"); p.append(icon("check"), el("span", null, x)); return p; }); if (!ag) { const t = el("div", "hf-today"); t.append(el("h2", null, "Welcome in"), el("p", null, "Your teacher hasn't posted this week yet."), ...extra); return [t]; }
        const d = ag.days[today], t = el("div", "hf-today"), ul = el("ul"); t.append(el("p", "hf-k", d ? "Today, " + Q.fullDay(d.d) : "This week, " + Q.weekWords(ag)), el("h2", null, !d ? "Here's what's coming" : d.off ? "No school today" : d.lt || d.l));
        if (d && !d.off && d.steps.length) { const ol = el("ol"); d.steps.forEach((s) => ol.append(el("li", null, s))); t.append(ol); } if (d && !d.off && d.note) t.append(el("p", "hf-tip", d.note)); t.append(...extra);
        ag.days.forEach((x, i) => { const li = el("li", (i === today ? "on" : i < today ? "past" : "") + (x.off ? " none" : "")); li.append(el("b", null, x.d), el("span", null, x.l)); if (x.tag) li.append(el("em", null, x.tag)); if (i === today) li.setAttribute("aria-current", "date"); ul.append(li); }); return [t, ul];
    }
    function askEl() {
        const q = Q.question(now.ag, today), h = el("h2", null, q.q), row = el("div", q.days ? "hf-picks days" : "hf-picks"), tip = el("p", null, q.days || q.picks.length > 1 ? "The answer is on your week, right below. Then everything opens." : "Look over your week below, then everything opens."); h.id = "hf-q"; tip.setAttribute("role", "status");
        q.picks.forEach((p) => { const b = btn(null, p.t, () => {
            if (!p.ok) { wrong.add(p.t); b.disabled = true; b.classList.add("no"); tip.textContent = "Not " + p.say + ". Check your week and try again."; return; }
            [...row.children].forEach((x) => { x.disabled = true; }); b.classList.add("yes"); b.prepend(icon("check")); tip.textContent = "That's it."; done = now.ag.h; const f = want; want = null; ctx.seen(done); setTimeout(() => { if (dead) return; paint(); if (f) f(); }, less.matches ? 0 : 650);
        }); if (q.days) b.setAttribute("aria-label", p.say); if (wrong.has(p.t)) { b.disabled = true; b.classList.add("no"); } row.append(b); });
        const w = el("div"); w.append(el("p", "hf-k", "New this week"), h, tip); return [w, row];
    }

    /* ---------- what they can open ---------- */
    const door = (id, t, s, c, why, fn) => { const b = btn("hf-door" + (why ? " shut" : ""), null, () => (why ? shutSays(t, why) : fn())), w = el("span"); b.style.setProperty("--c", c); w.append(el("b", null, t), el("small", null, why ? (why === now.after ? "After your game work" : "Closed for now") : s)); b.append(icon(why ? "lock" : id), w); if (why) b.setAttribute("aria-disabled", "true"); return b; };
    function doorsEl() {
        const one = /^(arc|pk|fr)$/.test(now.area), x = now.doors, l = [door("work", "My work", now.todo || "Assignments and tests", "#1F5240", "", () => ctx.pick("work"))];
        if (!one && now.path) l.push(door("ferry", "My Path", now.steps ? now.steps + (now.steps === 1 ? " step" : " steps") + " from your teacher" : "Your lighthouse and islands", "#245078", x.ferry, () => after(() => ctx.pick("ferry"))));
        if (!one) l.push(door("art", "Art Studio", "Draw and paint", "#8A3F5C", x.art, () => after(() => ctx.pick("art"))));
        if (!one) l.push(door("ward", "Wardrobe", "Your character and the Store", "#5B2F4F", x.ward, () => after(() => ctx.pick("ward")))); l.push(door("stats", "My stats", now.stats || "Levels, badges and bests", "#3A4048", "", () => ctx.pick("stats"))); return l;
    }
    const place = (p, big) => { const b = btn("hf-place" + (big ? " big" : "") + (p.shut ? " shut" : ""), null, () => (p.shut ? shutSays(p.t, p.shut) : after(() => ctx.go(p.id)))), im = el("img"), w = el("span"), g = el("i", null); im.src = card(p.id); im.alt = ""; im.width = 640; im.height = 360; im.decoding = "async"; w.append(el("b", null, p.t), el("small", null, p.shut ? "Closed for now" : p.d)); g.append(icon(p.shut ? "lock" : "walk")); b.append(im, w, g); if (p.shut) b.setAttribute("aria-disabled", "true"); else b.setAttribute("aria-label", "Go to " + p.t + ". " + p.d); return b; };
    const part = (h, s, ...kids) => { const x = el("section", "hf-part"), t = el("div", "hf-h"); t.append(el("h2", null, h)); if (s) t.append(el("p", null, s)); x.append(t, ...kids); return x; };
    function tilesEl() {
        const shut = now.doors.arcade, g = el("div", "hf-games"); if (shut) { const p = el("p", "hf-closed"); p.append(icon("lock"), el("span", null, shut === now.after ? "The games open when you finish your game work." : "The games are closed for now. " + shut)); return part("Play", "", p); }
        const l = (now.games || []).slice(0, TILES); l.forEach((x) => { const b = btn("hf-game" + (x.hot ? " hot" : ""), null, () => after(() => ctx.start(x.id))), im = el("img"); im.src = artOf(x.id); im.alt = ""; im.width = 420; im.height = 296; im.loading = "lazy"; im.decoding = "async"; b.append(im, el("b", null, x.t)); if (x.hot) b.append(el("em", null, x.hot)); b.setAttribute("aria-label", "Play " + x.t + (x.hot ? ", " + x.hot : "")); g.append(b); });
        const all = btn("hf-game all", null, () => after(() => ctx.pick("arcade"))); all.append(icon("grid"), el("b", null, "All games"), el("small", null, "Leaderboards too")); g.append(all); return part("Play", now.games ? "Tap a game to start it." : "Getting your games ready\u2026", g);
    }
    /** The harbor map (Dec 27, QUEUE 414, js/harborMap.js): every place at once, and where in it to start. */
    function mapEl() { const b = btn("hf-place map", null, () => after(() => ctx.map())), im = el("img"), w = el("span"), g = el("i"); im.src = new URL("../art/harbor/map-s.webp?v=1", import.meta.url).href; im.alt = ""; im.width = 1024; im.height = 576; im.decoding = "async"; w.append(el("b", null, "Harbor map"), el("small", null, "See all of it and pick where you start")); g.append(icon("map")); b.append(im, w, g); b.setAttribute("aria-label", "Open the harbor map"); return b; }
    function mainEl() {
        if (now.gw && now.gw.wait) return [workCard({ w: now.gw.w, r: now.gw.r, quiet: !!now.live, play: (id) => after(() => ctx.play(id)) })];
        const out = now.gw ? [workCard({ w: now.gw.w, r: now.gw.r, quiet: !!now.live, play: (id) => after(() => ctx.play(id)) })] : [], ps = now.places || [];
        if (/^(arc|pk|fr)$/.test(now.area)) { if (ps[0]) out.push(part("Today's place", ps[0].shut ? "" : "Your teacher opened it for your class.", place(ps[0], true))); return out; }
        if (now.area === "go" && ps.length) { const g = el("div", "hf-places"); g.append(...ps.map((p) => place(p))); if (now.map) g.prepend(mapEl()); out.push(part("Places to go", "Tap one and you're there.", g)); }
        out.push(tilesEl()); return out;
    }
    function paint() {
        const at = document.activeElement, had = root.contains(at) ? at.getAttribute("aria-label") || at.textContent : ""; root.classList.toggle("due", due()); root.dataset.area = now.area || "home";
        join.hidden = !now.live; if (now.live) { jt.textContent = now.live.go; js.textContent = now.live.t; join.setAttribute("aria-label", now.live.go + ". " + now.live.t + "."); }
        ask.hidden = !due(); const k = due() ? now.ag.h + ":" + today : ""; if (asked !== k) { asked = k; wrong = new Set(); ask.replaceChildren(...(k ? askEl() : [])); }
        days.replaceChildren(...weekEl()); doors.replaceChildren(...doorsEl()); main.replaceChildren(...mainEl());
        if (had && document.activeElement === document.body) { const b = [...root.querySelectorAll("button")].find((x) => (x.getAttribute("aria-label") || x.textContent) === had); if (b) b.focus({ preventScroll: true }); }
    }
    function sync() { if (dead) return; const was = now; now = ctx.now(); today = Q.todayAt(now.ag, now.day); const s = JSON.stringify([now.doors, now.live, now.bell, now.todo, now.steps, now.path, now.ag, now.day, now.seen, now.gw, now.gwSay, now.area, now.map, now.places, now.games, now.stats]); if (s === sig) return; const first = !sig; sig = s; paint(); if (!first && now.live && !was.live) say(now.live.t + ". " + now.live.go + " is at the top."); }
    function close() { if (dead) return; dead = true; clearTimeout(toasting); root.remove(); }
    /** The way out is loading: a card over the page with a picture of where they are going (id: "arc" "pk" "fr", or a door) -> a function that takes it away. */
    function leaving(words, id) { const c = el("div", "hf-cover"), i = el("div"); c.setAttribute("role", "status"); pic(c, { arc: "arcade", pk: "park", fr: "fair" }[id] || id); i.append(el("i", "hb-spin"), el("p", null, words)); c.append(i); document.body.append(c); return () => { c.classList.add("bye"); setTimeout(() => c.remove(), less.matches ? 0 : 240); if (!root.isConnected) close(); }; }
    sync();
    return { root, sync, note: toast, leaving, close, plain: true, get due() { return due(); } };
}
