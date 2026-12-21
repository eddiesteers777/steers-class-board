/* ==========================================
   Anchor Board — the class waiting room (Dec 18, 2026). Before a Vault Raid or Live Arena game starts, every student's
   character stands in one shared room: tap the floor (or use the arrow keys / WASD) to walk, and tap Wave, Dance or
   Cheer, or a quick line ("Ready!", "Good luck!", "Here we go!"). No typing, so nothing can be written to classmates.

   Saves: one small write per tap or key change (where they're walking TO, never a stream of positions while they
   walk), plus one per emote. Every screen walks each character there on its own at the same speed.
   Names never come from a student's device: the teacher's Remote writes rooms/{code}/roster/{uid} with the name it
   accepted (js/liveRoom.js, js/arenaLive.js), and this room shows only players on that list.
   The rules (database.rules.json, rooms/$code/l and roster) let only students on the list, and the room's teacher,
   read the room; each student writes only their own spot, and only while the game is in its waiting room.

   This file draws and moves; the page hands it a `net` to talk to the database (js/play.js), so it can be tried
   without one (tools/arena pictures).
========================================== */
import * as Buddy from "./buddy.js?v=2";

export const EMOTES = [["wave", "Wave"], ["dance", "Dance"], ["cheer", "Cheer"]];
export const SAYS = ["Ready!", "Good luck!", "Here we go!"];
const EMOTE_OK = new Set(EMOTES.map((x) => x[0])), SAY_OK = new Set(SAYS);
const EMOTE_MS = 2400, SPEED = 30;                 // a quick line shows this long; walking speed in % of the room a second
const X0 = 6, X1 = 94, Y0 = 36, Y1 = 92;           // where feet can stand (% of the room)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r1 = (v) => Math.round(v * 10) / 10;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const ICON = {
    shirt: '<path d="M20.4 3.5 16 2a4 4 0 0 1-8 0L3.6 3.5a2 2 0 0 0-1.3 2.2l.6 3.5a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.1a1 1 0 0 0 1-.8l.6-3.5a2 2 0 0 0-1.3-2.2z"/>',
    walk: '<circle cx="13" cy="4" r="2"/><path d="M9 21l2-6 3 3v3M7 12l3-4 4 2 3 3M11 15l-1-5"/>',
};
const svgIcon = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };

/** A spot as the database keeps it, cleaned (the rules check the same things). */
export function cleanSpot(v) {
    if (!v || typeof v !== "object") return null;
    const n = (k, lo, hi, d) => (typeof v[k] === "number" && isFinite(v[k]) ? clamp(v[k], lo, hi) : d);
    const x = n("x", 0, 100, 50), y = n("y", 0, 100, 60);
    return { x, y, tx: n("tx", 0, 100, x), ty: n("ty", 0, 100, y), d: v.d === -1 ? -1 : 1, e: EMOTE_OK.has(v.e) ? v.e : "", s: SAY_OK.has(v.s) ? v.s : "",
        ea: n("ea", 0, 9e15, 0), lk: Buddy.validLook(v.lk) ? v.lk : "" };
}

/**
 * Make the room. opts: {
 *   meId, myName (a stand-in until the roster has it), look,
 *   net: { watch(kind "roster" | "l", put(id, value), gone(id), fail()) -> stop, put(spot), drop() },
 *   onLook?: () => void   // shows a "Change my look" button (Vault Raid: scrolls to the character studio)
 * }
 * Returns { el, setLook(lk), stop() }. el can be put back on a redrawn page; it keeps running.
 */
export function mountBuddyLobby(opts = {}) {
    const net = opts.net, meId = opts.meId || "me";
    const wrap = el("section", "bl-wrap"); wrap.setAttribute("aria-label", "Class waiting room");
    const top = el("div", "bl-top"), ttl = el("h2", "bl-h", "Class waiting room"), count = el("span", "bl-count", "");
    top.append(ttl, count);
    const stage = el("div", "bl-stage"); stage.tabIndex = 0;
    stage.setAttribute("role", "application");
    stage.setAttribute("aria-label", "Waiting room. Use the arrow keys or tap the floor to walk.");
    const layer = el("div", "bl-players"), tags = el("div", "bl-players bl-tags");   // names sit on their own layer so a character never hides one
    // The scene: a night sky that moves slowly (stars, a glow, a skyline) over a tiled floor that runs toward the viewer.
    const sky = el("div", "bl-wall"), floor = el("div", "bl-floor");
    sky.append(el("i", "bl-stars"), el("i", "bl-stars bl-stars2"), el("i", "bl-glow"), el("i", "bl-moon"), el("i", "bl-city bl-city2"), el("i", "bl-city"));
    floor.append(el("i", "bl-grid"), el("i", "bl-spot"));
    stage.append(sky, floor, layer, tags);
    const bar = el("div", "bl-bar"), moves = el("div", "bl-moves"), says = el("div", "bl-says");
    EMOTES.forEach(([k, n]) => { const b = el("button", "bl-btn", n); b.type = "button"; b.onclick = () => act(k, ""); moves.append(b); });
    SAYS.forEach((t) => { const b = el("button", "bl-btn bl-say", t); b.type = "button"; b.onclick = () => act("", t); says.append(b); });
    bar.append(moves, says);
    const foot = el("div", "bl-foot"), hint = el("p", "bl-hint"); hint.append(svgIcon("walk"), el("span", null, "Tap the floor to walk. Arrow keys work too."));
    foot.append(hint);
    if (opts.onLook) { const b = el("button", "bl-btn bl-look"); b.type = "button"; b.append(svgIcon("shirt"), el("span", null, "Change my look")); b.onclick = () => opts.onLook(); foot.append(b); }
    wrap.append(top, stage, bar, foot);

    const sx = r1(30 + Math.random() * 40), sy = r1(50 + Math.random() * 30);
    const me = { x: sx, y: sy, tx: sx, ty: sy, d: 1, e: "", s: "", ea: 0, lk: Buddy.validLook(opts.look) ? opts.look : Buddy.seedLook(opts.myName || "") };
    const roster = new Map();        // uid -> the name the teacher's Remote accepted
    const spots = new Map();         // uid -> { v (from the database), x, y (where this screen has them now), node, seenE }
    const keys = new Set(); let stopped = false, raf = 0, last = 0, lastSig = "", stops = [];

    const mine = () => ({ x: r1(me.x), y: r1(me.y), tx: r1(me.tx), ty: r1(me.ty), d: me.d, e: me.e, s: me.s, ea: me.ea, lk: me.lk });
    function send(force) {
        if (stopped || !net) return;
        const p = mine(), k = JSON.stringify([p.tx, p.ty, p.d, p.e, p.s, p.ea, p.lk]);
        if (!force && k === lastSig) return;
        lastSig = k; Promise.resolve(net.put(p)).catch(() => {});
    }
    function act(e, s) {
        me.e = EMOTE_OK.has(e) ? e : ""; me.s = SAY_OK.has(s) ? s : ""; me.ea = Date.now();
        show(meId); send(true);
        const at = me.ea; setTimeout(() => { if (stopped || me.ea !== at) return; me.e = ""; me.s = ""; send(false); show(meId); }, EMOTE_MS);
    }
    function walkTo(x, y) { me.tx = r1(clamp(x, X0, X1)); me.ty = r1(clamp(y, Y0, Y1)); if (Math.abs(me.tx - me.x) > 0.5) me.d = me.tx > me.x ? 1 : -1; send(false); kick(); }

    stage.addEventListener("pointerdown", (ev) => {
        const r = stage.getBoundingClientRect(); if (!r.width) return;
        walkTo(((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.height) * 100);
        const dot = el("i", "bl-tap"); dot.style.left = ((ev.clientX - r.left) / r.width) * 100 + "%"; dot.style.top = ((ev.clientY - r.top) / r.height) * 100 + "%";
        stage.append(dot); setTimeout(() => dot.remove(), 600);
    });
    const KEY = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
    function keyTarget() {
        let vx = 0, vy = 0; keys.forEach((k) => { vx += KEY[k][0]; vy += KEY[k][1]; });
        if (!vx && !vy) { walkTo(me.x, me.y); return; }                 // let go: stop where they are (one write)
        // Hold a key: walk toward that wall (one write), stop on release.
        walkTo(vx ? (vx < 0 ? X0 : X1) : me.x, vy ? (vy < 0 ? Y0 : Y1) : me.y);
    }
    stage.addEventListener("keydown", (ev) => { const k = ev.key.toLowerCase(); if (!KEY[k]) return; ev.preventDefault(); if (keys.has(k)) return; keys.add(k); keyTarget(); });
    stage.addEventListener("keyup", (ev) => { const k = ev.key.toLowerCase(); if (!KEY[k] || !keys.has(k)) return; keys.delete(k); keyTarget(); });
    stage.addEventListener("blur", () => { if (keys.size) { keys.clear(); keyTarget(); } });

    /** One player's character, made the first time they show. */
    function node(id) {
        const s = spots.get(id); if (s.node) return s.node;
        const n = el("div", "bl-p" + (id === meId ? " mine" : "")), bub = el("div", "bl-bub"), box = el("div", "bl-char");
        box.innerHTML = Buddy.svg(s.v.lk || Buddy.seedLook(roster.get(id) || ""), { size: 64 }); box.setAttribute("aria-hidden", "true");
        Buddy.animate(box, { live: true });
        const tag = el("div", "bl-name"); tag.append(el("span", null, ""));
        if (id === meId) tag.classList.add("mine");
        n.append(bub, box); layer.append(n); tags.append(tag); s.node = n; s.tag = tag; return n;
    }
    /** Put a player's name, look, line and emote on their character. */
    function show(id) {
        const s = spots.get(id); if (!s) return;
        if (id === meId) s.v = mine();
        const name = roster.get(id) || (id === meId ? opts.myName || "" : "");
        const n = node(id), v = s.v;
        s.tag.firstChild.textContent = name + (id === meId ? " (you)" : "");
        const lk = v.lk || Buddy.seedLook(name), svg = n.querySelector("svg.bd");
        if (svg && svg.getAttribute("data-lk") !== lk) Buddy.restyle(svg, lk);
        // Dec 21: timed from when it got here; the sender's clock may be off from this one, and their waves then never showed
        const fresh = Date.now() - (id === meId ? +v.ea || 0 : s.heard || 0) < EMOTE_MS, bub = n.querySelector(".bl-bub");
        bub.textContent = fresh ? v.s : ""; bub.classList.toggle("on", !!(fresh && v.s));
        if (fresh && v.e && v.ea !== s.seenE) { s.seenE = v.ea; Buddy.emote(n.querySelector(".bl-char"), v.e); }
        n.classList.toggle("left", v.d === -1);
    }
    function place(id) {
        const s = spots.get(id); if (!s || !s.node) return;
        s.node.style.left = s.tag.style.left = s.x + "%"; s.node.style.top = s.tag.style.top = s.y + "%"; s.node.style.zIndex = s.tag.style.zIndex = String(10 + Math.round(s.y));
        s.node.style.setProperty("--s", (0.78 + 0.34 * clamp((s.y - Y0) / (Y1 - Y0), 0, 1)).toFixed(3));   // farther back looks smaller
        s.node.classList.toggle("walking", Math.hypot((s.v.tx ?? s.x) - s.x, (s.v.ty ?? s.y) - s.y) > 0.3);
    }
    /** Who shows: me, and everyone the teacher's list names who has a spot. */
    const visible = (id) => id === meId || roster.has(id);
    function refresh() {
        spots.forEach((s, id) => { const on = visible(id); if (on) { show(id); place(id); } else if (s.node) { s.node.remove(); s.tag.remove(); s.node = null; } });
        let n = 0; spots.forEach((_, id) => { if (visible(id)) n++; });
        count.textContent = n === 1 ? "Just you so far" : n + " here";
    }
    function frame(ts) {
        raf = 0; if (stopped) return;
        const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts; let moving = false;
        spots.forEach((s, id) => {
            const v = id === meId ? me : s.v, dx = v.tx - s.x, dy = v.ty - s.y, dist = Math.hypot(dx, dy);
            if (dist > 0.05) {
                const step = Math.min(dist, SPEED * dt); s.x += (dx / dist) * step; s.y += (dy / dist) * step; moving = true;
                if (Math.abs(dx) > 0.5) { const d = dx > 0 ? 1 : -1; if (id === meId) me.d = d; else s.v.d = d; if (s.node) s.node.classList.toggle("left", d === -1); }
            }
            if (id === meId) { me.x = s.x; me.y = s.y; }
            if (visible(id)) place(id);
        });
        if (moving) kick(); else last = 0;
    }
    function kick() { if (!raf && !stopped) raf = requestAnimationFrame(frame); }

    spots.set(meId, { v: mine(), x: me.x, y: me.y, node: null, seenE: 0 });
    refresh(); kick();
    if (net) {
        const fail = () => { wrap.hidden = true; };   // an older Remote that doesn't write the list yet: keep the page as it was
        stops.push(net.watch("roster", (id, nm) => { roster.set(id, String(nm || "").slice(0, 24)); refresh(); }, (id) => { roster.delete(id); refresh(); }, fail));
        stops.push(net.watch("l", (id, raw) => {
            if (id === meId) return;
            const v = cleanSpot(raw); if (!v) return;
            const s = spots.get(id);
            if (s) { if (v.ea !== s.v.ea) s.heard = Date.now(); s.v = v; } else spots.set(id, { v, x: v.x, y: v.y, node: null, seenE: v.ea });   // a line said before I came in doesn't replay
            refresh(); kick();
        }, (id) => { const s = spots.get(id); if (s && s.node) { s.node.remove(); s.tag.remove(); } spots.delete(id); refresh(); }, fail));
        send(true);
    }
    return {
        el: wrap,
        setLook(lk) { if (!Buddy.validLook(lk) || lk === me.lk) return; me.lk = lk; show(meId); send(false); },
        stop() {
            if (stopped) return; stopped = true; if (raf) cancelAnimationFrame(raf);
            stops.forEach((f) => { try { if (f) f(); } catch (e) { /* gone */ } }); stops = [];
            if (net) Promise.resolve(net.drop()).catch(() => {});
            wrap.remove();
        },
    };
}
