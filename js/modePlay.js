/* ==========================================
   Anchor Board — the student game's modes on a student's own screen (Dec 21, 2026).
   js/play.js keeps the joining, the question, the work pad and the steps, the same as Vault Raid. This file draws what a
   mode adds: the three steps in the waiting room, the chips and the button in the game bar, the "Right!" screen with its
   move (claim a land, fire, buy, go up), and Game over. Every move is only a request; the teacher's Remote decides.
   The move panel (#mdplay) is updated in place, so a classmate's battle never closes it or loses a pick.
========================================== */
import * as MC from "./modeCore.js?v=2";
import { LANDS } from "./islandMap.js?v=1";
import { islandMap, img, el, move, calm } from "./modeArt.js?v=2";

let C = null, ST = null, PN = null;   // PN: the panel on screen { el, key, paint, result }
const MS = { sent: 0, seen: 0, sel: -1, n: 0, note: "", bad: false, tm: 0, last: "" };
export function mountModePlay(ctx) { C = ctx; ST = ctx.ST; }
/** The mode of the room this student is in, "" for Vault Raid. */
export const mode = () => (ST && ST.room && ST.room.gk && ST.room.kind !== "arena" ? ST.room.gk : "");
const M = () => MC.modeOf(mode());
const gsOf = (m) => (m && m.gs) || MC.newPlayer(mode()) || {};
const s1 = (n, a, b) => n + " " + (n === 1 ? a : b || a + "s");
const playing = (m) => m && m.status === "play" && !m.exit && !m.redo;

/* ---------- joining and the waiting room ---------- */
/** No vault code to set: join as soon as the name is picked. */
export function join(card) {
    card.append(el("h1", null, "Joining " + M().nm + "…"), el("p", "plead", "Hang on a second."));
    if (ST.busy || !ST.pick) return; ST.busy = true;
    const p = ST.pick; C.send(C.pickEntry(p)).then(() => { ST.busy = false; if (ST.pick === p && ST.step === "vault") { if (ST.err) ST.step = "name"; else { ST.step = "play"; ST.me = null; } C.redraw(); } });
}
export function howCard() {
    const w = el("div", "mdhowto"), h = el("div", "mdhowtop"), t = el("div"); h.append(img("", "card-" + mode())); t.append(el("h2", null, M().nm), el("p", null, M().tag)); h.append(t); w.append(h);
    const l = el("ol"); M().how.forEach(([ic, x]) => { const i = el("li"); i.append(el("span", null, ic), el("b", null, x)); l.append(i); }); w.append(l); return w;
}

/* ---------- the game bar ---------- */
/** What sits beside Name in the bar. chip(label, value, class) adds one. */
export function chips(m, chip) {
    const k = mode(), g = gsOf(m), up = MS.coins != null && m.c > MS.coins ? " up" : ""; MS.coins = m.c;
    if (k === "grab") { if (m.status !== "lobby") chip("Troops", String(g.tr || 0)); }
    else if (k === "kraken") { chip("Points", String(m.c), "coin" + up); }
    else if (k === "reef") { chip("To spend", String(g.w || 0), "coin" + up); chip("Earned", String(m.c)); }
    else { chip("Banked", String(m.c), "coin" + up); if (g.h) chip("Holding", String(g.h), "mdholdc" + (g.air ? " air" : "")); }
    if (playing(m)) { const e = (g.ef || 0) % MC.EFFORT_EVERY; chip("Effort", "●".repeat(e) + "○".repeat(MC.EFFORT_EVERY - e), "mdef"); }
}
/** Place in the class: only where students play for themselves, and only near the top (a low place on screen all game helps nobody). */
export const showPlace = (m) => (mode() === "reef" || mode() === "dive") && m.c > 0 && m.rank <= 5;
/** Kraken: did the crew finish ahead? */
export const crewWon = () => { const G = (ST.room && ST.room.g) || {}; return MC.crewLead(G) > 0; };
/** The button in the game bar over a question: the map, the ship or the reef. */
export function tool(m) {
    const k = mode(), g = gsOf(m); if (!playing(m) || k === "dive") return null;
    const [t, hot] = k === "grab" ? ["🗺️ Map" + (g.tr ? " · " + s1(g.tr, "troop") : ""), g.tr > 0] : k === "kraken" ? ["⚓ Ship" + (g.mv ? " · " + s1(g.mv, "move") : ""), g.mv > 0] : ["🐠 Reef · " + g.w + " shells", MC.CREATURES.some((c, i) => g.it[i] < MC.COPY_MAX && MC.priceOf(g, i) <= g.w)];
    const b = C.btn("pbtn hack mdtool" + (hot ? " hot" : ""), t, () => { ST.view = "mode"; ST.err = ""; MS.note = ""; C.redraw(); }); b.dataset.t = t; return b;
}
/** Boosts and warnings beside the question. */
export function fx(m) {
    const l = [], g = gsOf(m), R = (ST.room && ST.room.g) || {}, k = mode();
    if (k === "dive" && g.air) l.push(["shield", "Air tank: one miss won't send you up", ""]); if (k === "dive" && g.x2) l.push(["double", "Treasure map: next find ×2", ""]);
    if (k === "dive" && g.h) l.push(["bag", "Holding " + g.h + ". Get this right to go deeper", ""]);
    if (k === "reef" && g.half) l.push(["double", "Next creature is half price", ""]);
    if (k === "kraken" && R.big) l.push(["jam", "Big slam coming! Raise the shield", "bad"]);
    return l;
}

/* ---------- a move ---------- */
function act(cmd, arg) {
    if (MS.sent) return; const n = MS.sent = Date.now(); MS.note = ""; MS.bad = false; C.sfx("tap"); C.send({ sb: { n, to: String(arg == null ? "" : arg), k: "gm:" + cmd } }); paint();
    setTimeout(() => { if (MS.sent === n) { MS.sent = 0; MS.bad = true; MS.note = "Your teacher's screen didn't answer. Try again."; paint(); } }, 10000);
}
/** Something new from the Remote about me: a move's result, or a dive that a miss ended. */
export function onMe(m) {
    if (!mode()) return; const a = m.ga;
    if (a && a.n && MS.sent === a.n) { MS.sent = 0; MS.seen = a.n; MS.bad = !a.ok; if (!a.ok) { MS.note = a.why || "That didn't work. Try again."; MS.res = null; } else { MS.note = ""; MS.res = a; MS.fresh = true; result(a); } }
    // Steps and tries stay on the question, so the news that the sub came up shows on top of it.
    if (m.fb && m.fb.ef && !m.fb.ok && MS.efId !== m.fb.q) { MS.efId = m.fb.q; C.toast("💪 Effort bonus: " + m.fb.ef + "!", "good"); C.sfx("box"); }
    const f = m.fb, id = f && f.gm && !f.ok ? f.q + "_" + (f.t || 0) + (f.gm.air ? "a" : "") : "";
    if (id && id !== MS.missId) { const g = f.gm; MS.missId = id; if (f.step || f.retry) { if (g.air && g.kept == null) C.toast("Your air tank saved your dive!", "good"); else if (g.kept != null) C.toast("You came up with half: " + g.kept + " banked.", ""); } }
}
function result(a) {
    if (a.k === "win") { C.sfx(a.isle != null ? "win" : "crack"); if (a.isle != null) C.confetti(140, 0.4, 0.4); } else if (a.k === "lose") C.sfx("miss"); else if (a.k === "add") C.sfx("box");
    else if (a.k === "f") { C.sfx(a.kill ? "win" : "crack"); if (a.kill) C.confetti(170, 0.5, 0.35); } else if (a.k === "s" || a.k === "r") C.sfx("box"); else if (a.k === "buy") { C.sfx("box"); if (a.bonus) C.confetti(120, 0.5, 0.4); } else if (a.k === "bank") { C.sfx("streak"); C.confetti(Math.min(160, 50 + a.v), 0.5, 0.4, ["#F2B33D", "#F6C866", "#FFFFFF"]); }
}
const paint = () => { if (PN && PN.el.isConnected) PN.paint(ST.me); };
/** The room or my entry changed while the move panel is up: update it in place. True when that was all there was to do. */
export function update() {
    if (!PN || !PN.el.isConnected || !mode()) return false; const m = ST.me; if (!m || !playing(m) || ST.roomGone || PN.key !== keyNow(m)) return false; paint(); return true;
}
const keyNow = (m) => [mode(), ST.view, ST.view === "fb" && m.fb ? m.fb.q + "_" + (m.fb.t || 0) : "", ST.err].join("|");
function panel(m) {
    const w = el("div", "mdpan md-" + mode()); w.id = "mdplay"; PN = Object.assign({ grab: grabPanel, kraken: krakenPanel, reef: reefPanel, dive: divePanel }[mode()](w), { el: w, key: keyNow(m) }); PN.paint(m); return w;
}
const noteLine = () => { const n = el("p", "mdnote"); n.setAttribute("role", "status"); return n; };
const setNote = (n, t, bad) => { n.textContent = t || ""; n.classList.toggle("bad", !!bad); n.hidden = !t; };
const nextBtn = (label) => C.btn("pbtn go mdnext", label || "Next question", () => { ST.view = "q"; MS.res = null; MS.note = ""; MS.sel = -1; C.redraw(); });

/** The screen after a right answer: what it earned on top, the move under it. */
export function rightView(card, m, f, key, fresh) {
    const k = mode(), g = f.gm || {}; card.classList.add("wide", "mdright", "still"); if (fresh) { MS.res = null; MS.note = ""; MS.sel = -1; }
    const top = el("div", "mdtop"), tx = el("div", "mdtoptx"), pl = el("div", "mdchips"); top.append(C.buddyEl(C.myLook(m), { size: 62, face: true, move: fresh ? "cheer" : "", live: true }));
    tx.append(el("h1", null, f.fixed ? "Your teacher counted it!" : f.second ? "You fixed it!" : f.redo ? "You got it this time!" : ["Right!", "Nailed it!", "Yes!", "Correct!", "Got it!"][(f.q || 0) % 5]));
    const chip = (t, c) => pl.append(el("span", "pgain" + (c ? " " + c : ""), t)), st = m.st || 1;
    if (f.redo || !f.gm) { if (f.plus) chip("+" + f.plus + " " + M().unit, "hot"); }
    else if (k === "grab") { chip("+" + s1(g.tr, "troop"), "hot"); if (g.dbl) chip("Bonus round ×2", "hot"); (g.why || []).filter((x) => !x.startsWith("Right answer")).forEach((x) => chip(x)); }
    else if (k === "kraken") { chip("+1 move", "hot"); if (g.pw !== 1) chip(g.pw > 1 ? "Power ×" + g.pw : "Quick guess first: half power"); chip("+" + g.plus + " points"); }
    else if (k === "reef") { chip("+" + g.plus + " shells", "hot"); if (g.pay) chip("Your reef paid " + g.pay); if (g.extra) chip("Catch-up boost +" + g.extra); }
    else { if (g.bottom) chip("You reached the bottom! +" + g.plus + " banked", "hot"); else chip("Down to " + g.d * MC.METERS + " m · +" + g.loot, "hot"); if (g.x2) chip("Treasure map ×2", "hot"); if (g.air) chip("🫧 You found an air tank"); if ((f.x2 || []).includes("comeback")) chip("Catch-up boost"); }
    if (f.ef) chip("💪 Effort bonus: " + f.ef, "hot");
    if (st > 1 && !f.second && !f.redo) chip("🔥 " + st + " in a row");
    tx.append(pl); top.append(tx); card.append(top);
    C.once(key, () => { C.confetti(st >= 5 ? 130 : st >= 3 ? 90 : 50, 0.5, 0.12); C.sfx(k === "dive" && g.bottom ? "win" : st >= 3 ? "streak" : "right"); });
    if (!playing(m) || f.redo) { card.append(nextBtn("OK")); return; }
    card.append(panel(m));
}
/** The map, the ship or the reef, opened from the game bar. */
export function view(card) { card.classList.add("wide", "mdright", "still"); card.append(panel(ST.me)); }
/** After a miss: only Deep or Done has news. */
export function missLine(card, f) {
    const g = f.gm; if (!g || (g.kept == null && !g.air)) return;
    const p = el("p", "mdmiss"); p.append(el("b", null, g.kept == null ? "🫧 Your air tank saved your dive." : "⬆️ Your sub came up from " + g.d * MC.METERS + " m."), document.createTextNode(g.kept == null ? " You still have " + g.h + "." : " " + g.kept + " banked" + (g.lost ? ", " + g.lost + " lost." : "."))); card.append(p);
}

/* ---------- Island Grab: the map ---------- */
const die = (n, t) => { const d = el("i", "mddie d" + n); if (t) d.style.setProperty("--tc", t); for (let i = 0; i < 9; i++) d.append(el("u")); d.setAttribute("aria-hidden", "true"); return d; };
function diceBox(a, mine, foe) {
    const w = el("div", "mddice"); String(a.dice || "").split("|").slice(-4).forEach((r, i) => { const [A, B] = r.split("-"), row = el("div"); [...(A || "")].forEach((n) => row.append(die(n, mine))); row.append(el("small", null, "vs")); [...(B || "")].forEach((n) => row.append(die(n, foe))); w.append(row); move(row, [{ opacity: 0, transform: "translateY(-10px) rotate(-3deg)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: i * 230, fill: "backwards", easing: "ease-out" }); });
    return w;
}
function grabPanel(w) {
    const T = MC.TEAM_NAMES, map = islandMap(T, (i) => { if (MS.sent) return; MS.res = null; MS.note = ""; MS.sel = MS.sel === i ? -1 : i; MS.n = 0; C.sfx("tap"); paint(); });
    const dock = el("div", "mddock"), body = el("div", "mdbody"), nt = noteLine(), nx = nextBtn(); const mw = el("div", "mdmapw"); mw.append(map.el); dock.append(body, nt, nx); w.append(mw, dock); let was = "";
    return { paint(m) {
        const mp = MC.readMap(ST.room && ST.room.g), t = +m.tmi || 0, g = gsOf(m), tr = g.tr || 0, can = tr > 0 ? MC.reach(mp, t) : [], lock = Math.max(+m.lock || 0, +(ST.room && ST.room.lock) || 0) > Date.now(), i = MS.sel;
        map.update(mp, { sel: i, can: lock ? can.filter((x) => mp.o[x] < 0) : can, mine: t }); setNote(nt, MS.note, MS.bad); nx.classList.toggle("quiet", tr > 0);
        // Only when something it shows changed: a classmate's battle must not swap a button out from under a finger.
        const sig = JSON.stringify([tr, i, i >= 0 ? [mp.o[i], mp.n[i], can.includes(i)] : 0, MS.n, MS.sent, lock, MS.res ? [MS.res.n, mp.n[MS.res.l]] : 0]); if (sig === was) return; was = sig; body.textContent = "";
        const head = el("div", "mdtroops"); head.append(el("b", null, String(tr)), el("span", null, tr === 1 ? "troop to place" : "troops to place")); head.style.setProperty("--tc", MC.TEAM_COLORS[t]); body.append(head);
        if (MS.res && MS.res.l != null) {
            const a = MS.res, L = LANDS[a.l], box = el("div", "mdres " + (a.k === "lose" ? "bad" : "good")), foe = a.from >= 0 ? MC.TEAM_COLORS[a.from] : "#5E6E85";
            if (a.dice) box.append(diceBox(a, MC.TEAM_COLORS[t], foe));
            box.append(el("b", null, a.k === "add" ? L.nm + " now has " + s1(a.now, "troop") : a.k === "win" ? (a.isle != null ? "You took the whole island!" : "You took " + L.nm + "!") : L.nm + " held"), el("span", null, a.k === "add" ? "Harder to take now." : a.k === "win" ? s1(mp.n[a.l] || a.left, "troop") + " standing guard. +" + a.pts + " points" : s1(a.left, "defender") + " left. Send more next time."));
            body.append(box);
            if (MS.fresh && a.dice) { MS.fresh = false; move(box.children[1], [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 230 * box.firstChild.children.length, fill: "backwards" }); }
            if (tr) body.append(el("p", "mdhint", "Tap another land to use the rest.")); return;
        }
        if (i < 0 || !LANDS[i]) { body.append(el("p", "mdhint", tr ? "Tap a glowing land to take it, or one of your own to guard it." : "Answer a question to earn more troops. Tap a land to see who holds it.")); return; }
        const L = LANDS[i], o = mp.o[i], d = mp.n[i], mine = o === t, box = el("div", "mdland"); box.style.setProperty("--tc", o < 0 ? "#5E6E85" : MC.TEAM_COLORS[o]);
        box.append(el("b", null, L.nm), el("span", null, (o < 0 ? "Wild" : mine ? "Your team's" : T[o][0] + " " + T[o][1]) + " · " + s1(d, "troop"))); body.append(box);
        if (!tr) { body.append(el("p", "mdhint", "Answer a question to earn troops.")); return; }
        if (!mine && !can.includes(i)) { body.append(el("p", "mdhint", "Too far. Pick a land next to one of yours.")); return; }
        if (!mine && o >= 0 && lock) { body.append(el("p", "mdhint", "Truce! No attacks on teams right now.")); return; }
        const top = mine ? Math.min(tr, MC.LAND_MAX - d) : tr; if (top < 1) { body.append(el("p", "mdhint", L.nm + " is full. " + MC.LAND_MAX + " troops is the most a land can hold.")); return; }
        if (!MS.n || MS.n > top) MS.n = top;
        const st = el("div", "mdstep"), val = el("b", null, String(MS.n)), set = (v) => { MS.n = Math.max(1, Math.min(top, v)); paint(); }, a = C.btn("mdpm", "−", () => set(MS.n - 1)), b = C.btn("mdpm", "+", () => set(MS.n + 1)); a.disabled = MS.n <= 1; b.disabled = MS.n >= top; a.setAttribute("aria-label", "Fewer troops"); b.setAttribute("aria-label", "More troops"); st.append(a, val, b); body.append(st);
        if (!mine) { const p = Math.round(100 * MC.odds(MS.n, d)), od = el("div", "mdodds " + (p >= 65 ? "hi" : p >= 40 ? "mid" : "lo")), br = el("i"), fi = el("u"); fi.style.width = p + "%"; br.append(fi); od.append(el("b", null, p + "% chance to win"), br, el("small", null, MS.n + " against " + d)); body.append(od); }
        const go = C.btn("pbtn go mdgo", MS.sent ? "Rolling…" : mine ? "Guard with " + MS.n : o < 0 ? "Claim it with " + MS.n : "Attack with " + MS.n, () => act("a", i + ":" + MS.n)); if (mine && MS.sent) go.textContent = "Moving…"; go.disabled = !!MS.sent; body.append(go);
    } };
}

/* ---------- Kraken: the ship ---------- */
function meter(cls, name) { const w = el("div", "mdmeter " + cls), i = el("i"), t = el("span"), v = el("b"); t.append(document.createTextNode(name + " "), v); w.append(i, t); return { el: w, set(p, x) { i.style.width = Math.max(0, Math.min(100, p)) + "%"; v.textContent = x; } }; }
function krakenPanel(w) {
    const art = el("div", "mdsea"), kr = img("mdkr", "kraken"), sh = img("mdhull", "ship"), hp = meter("hp", ""), hu = meter("hull", "Ship"), sd = meter("shield", "Shield"), ev = el("p", "mdwarn"), tally = el("p", "mdtally"), body = el("div", "mdbody"), nt = noteLine(), nx = nextBtn(); art.append(img("mdbg", "storm"), kr, sh, hp.el, hu.el, sd.el, ev, tally); w.append(art, body, nt, nx); let was = "";
    return { paint(m) {
        const G = (ST.room && ST.room.g) || {}, g = gsOf(m), lv = +G.lv || 1; hp.set(100 * G.hp / G.mx, MC.KRAKENS[(lv - 1) % MC.KRAKENS.length] + " " + G.hp); hu.set(G.hull, G.hull + "%"); sd.set(100 * G.sh / 60, G.sh ? "blocks " + G.sh : "down"); kr.style.filter = lv > 1 ? "hue-rotate(" + ((lv - 1) % 6) * 47 + "deg)" : "";
        ev.textContent = G.big ? (G.sh >= G.dm ? "Big slam coming. The shield can take it!" : "Big slam coming! The shield needs " + Math.max(1, Math.ceil(G.dm - G.sh)) + " more.") : G.hull < MC.HURT ? "Badly hurt! Cannons do half. Repair the ship." : "Next hit: " + G.dm + " damage"; ev.classList.toggle("big", (!!G.big && G.sh < G.dm) || G.hull < MC.HURT); tally.textContent = "Crew " + (+G.kd || 0) + " · Kraken " + (+G.sunk || 0);
        setNote(nt, MS.note, MS.bad); nx.classList.toggle("quiet", g.mv > 0);
        const sig = JSON.stringify([g.mv, g.pw, m.players, MS.sent, MS.res ? MS.res.n : 0, G.sh >= 60, G.hull >= 100, G.big && G.sh < G.dm, G.hull < MC.HURT]); if (sig === was) return; was = sig; body.textContent = "";
        if (MS.res) {
            const a = MS.res, b = el("div", "mdres good"); b.append(el("b", null, a.k === "f" ? (a.kill ? "You fired the last shot!" : "Hit! " + a.v + " damage") : a.k === "s" ? "Shield up " + Math.max(1, Math.round(a.v)) : "Ship repaired " + Math.max(1, Math.round(a.v)) + "%"), el("span", null, (a.clutch ? (a.k === "s" ? "Just in time for the big slam. " : "The ship really needed that. ") : "") + "+" + a.pts + " points")); body.append(b); move(b, [{ transform: "scale(.8)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260 });
            if (!g.mv) return;
        }
        if (!g.mv) { body.append(el("p", "mdhint", "Answer a question to earn a move.")); return; }
        const pw = g.pw / g.mv, n = Math.max(3, +m.players || 3), row = el("div", "mdmoves"); body.append(el("p", "mdhint", s1(g.mv, "move") + " to use" + (pw > 1.01 ? ". Your streak gives it ×" + Math.round(pw * 100) / 100 + " power." : ".")));
        [["f", "💥", "Fire", Math.max(1, Math.round(10 * pw * MC.firePower(G))) + " damage" + (G.hull < MC.HURT ? " (half)" : ""), false], ["s", "🛡️", "Raise the shield", "+" + Math.max(1, Math.round(130 / n * pw)) + " blocked", G.sh >= 60], ["r", "🔨", "Repair", "+" + Math.max(1, Math.round(100 / n * pw)) + "% ship", G.hull >= 100]].forEach(([k, ic, t, s, full]) => { const need = k === "s" && G.big && G.sh < G.dm || k === "r" && G.hull < MC.HURT, b = C.btn("mdmove" + (need ? " need" : ""), null, () => act(k)); b.append(el("i", null, ic), el("b", null, t), el("small", null, full ? "Full" : s)); b.disabled = !!MS.sent || full; row.append(b); }); body.append(row);
    } };
}

/* ---------- Reef Builder: the shop ---------- */
/** A student's own reef as a picture strip. */
function reefStrip(g) {
    const w = el("div", "mdmyreef"); w.append(img("mdbg", "reef")); let n = 0;
    MC.CREATURES.forEach(([k], i) => { for (let j = 0; j < g.it[i]; j++, n++) { const e = img("c-" + k, "cr-" + k), s = (n * 37 + i * 11 + j * 23) % 88; e.style.left = 2 + s + "%"; if (k === "coral" || k === "crab") e.style.bottom = (j % 2) * 5 - 2 + "%"; else e.style.top = 4 + (n * 29 + i * 7) % 52 + "%"; if ((n + i) % 2 && k !== "coral") e.style.scale = "-1 1"; w.append(e); } });
    if (!n) w.append(el("p", null, "Your reef is empty. Buy your first creature!")); return w;
}
function reefPanel(w) {
    const top = el("div", "mdreeftop"), strip = el("div"), shop = el("div", "mdshop"), nt = noteLine(), nx = nextBtn(); const line = el("div", "mdreefline"), hint = el("p", "mdhint"); line.append(top, nx); w.append(line, hint, nt, strip, shop); let was = "", shopWas = "";
    return { paint(m) {
        const g = gsOf(m), pay = MC.payOf(g), kinds = MC.kindsOf(g), v = MC.varietyOf(g); top.textContent = "";
        const a = el("div", "mdbig"), b = el("div", "mdbig"); a.append(el("b", null, String(g.w)), el("span", null, "shells to spend")); b.append(el("b", null, "+" + pay), el("span", null, "from your reef on every right answer")); top.append(a, b); hint.textContent = v ? "Variety bonus: +" + v * 100 + "%" + (kinds < 8 ? ". All 8 kinds makes it +25%." : "") : "Variety bonus: own 4 different kinds for +10%. You have " + kinds + ".";
        const sig = g.it.join(); if (sig !== was) { strip.replaceChildren(reefStrip(g)); was = sig; }
        const r = MS.res; setNote(nt, r && r.k === "buy" ? (r.bonus ? MC.kindsOf(g) + " kinds! Your reef now pays " + r.bonus + "% more. " : "") + MC.CREATURES[r.i][1] + " moved in. Your reef went from " + r.was + " to " + r.pay + " a question." : MS.note, MS.bad); nt.classList.toggle("good", !!(r && r.k === "buy")); hint.hidden = !nt.hidden;
        const ss = JSON.stringify([g, MS.sent]); if (ss === shopWas) return; shopWas = ss; shop.textContent = "";
        MC.CREATURES.forEach(([k, nm, , gives], i) => {
            const own = g.it[i], cost = MC.priceOf(g, i), full = own >= MC.COPY_MAX, ok = !full && g.w >= cost, c = C.btn("mdbuy" + (ok ? " ok" : "") + (own ? " own" : ""), null, () => act("b", i)), dots = el("span", "mddots");
            for (let j = 0; j < MC.COPY_MAX; j++) dots.append(el("i", j < own ? "on" : "")); const pic = el("span", "mdbuypic"); pic.append(img("", "cr-" + k));
            c.append(pic, el("b", null, nm), el("small", null, "+" + gives + " each question"), dots, el("em", null, full ? "Full" : cost + " shells")); c.disabled = !ok || !!MS.sent; c.setAttribute("aria-label", nm + ", pays " + gives + " a question, " + (full ? "full" : "costs " + cost + " shells") + ", you have " + own); shop.append(c);
        });
        nx.classList.toggle("quiet", false);
    } };
}

/* ---------- Deep or Done: go up or keep diving ---------- */
function divePanel(w) {
    const tr = el("div", "mdtrench"), sub = el("div", "mdmysub"), body = el("div", "mdbody"), nt = noteLine(); tr.append(img("mdbg", "trench")); const Y = (d) => (d ? 14 + d * 9.3 : 7);
    MC.FINDS.forEach(([nm, p], i) => { const x = el("div", "mdmark"); x.style.top = Y(i + 1) + "%"; x.append(el("small", null, (i + 1) * MC.METERS + " m"), img("", p)); x.title = nm; tr.append(x); }); sub.append(img("", "sub-ocean")); tr.append(sub); w.append(tr, body); let y = null, was = "";
    return { paint(m) {
        const g = gsOf(m), d = g.d || 0, f = m.fb && m.fb.gm, bot = f && f.bottom && ST.view === "fb" && !MS.res, ny = Y(bot ? MC.BOTTOM : d); if (y != null && y !== ny) move(sub, [{ top: y + "%" }, { top: ny + "%" }], { duration: 1300, easing: "ease-in-out" }); else if (y == null && f && f.loot && !MS.res) move(sub, [{ top: Y((bot ? MC.BOTTOM : d) - 1) + "%" }, { top: ny + "%" }], { duration: 1200, easing: "ease-in-out" }); sub.style.top = ny + "%"; y = ny;
        [...tr.querySelectorAll(".mdmark")].forEach((x, i) => x.classList.toggle("got", i < (bot ? 8 : d))); setNote(nt, MS.note, MS.bad);
        const sig = JSON.stringify([g, m.c, MS.sent, MS.res ? MS.res.n : 0]); if (sig === was) return; was = sig; body.textContent = "";
        if (MS.res && MS.res.k === "bank") { const b = el("div", "mdres good"); b.append(el("b", null, MS.res.v + " banked!"), el("span", null, "It's yours for good. Total: " + m.c + ".")); body.append(b, nextBtn("Dive again")); return; }
        if (bot || !g.h) { const b = el("div", "mdres good"); b.append(el("b", null, bot ? "The treasure at the bottom!" : "Your sub is at the surface"), el("span", null, bot ? f.plus + " banked. You made it all the way down." : "Answer the next question to dive.")); body.append(b, nextBtn(bot ? "Dive again" : "Next question")); return; }
        const F = MC.FINDS[d - 1], N = MC.FINDS[d], h = el("div", "mdholding"); h.append(img("", F[1]), el("b", null, String(g.h)), el("span", null, "in your sub. You found " + F[0].charAt(0).toLowerCase() + F[0].slice(1) + ".")); body.append(h, nt);
        const row = el("div", "mdchoose"), up = C.btn("mdup", null, () => act("u")), go = C.btn("mddown", null, () => { ST.view = "q"; MS.res = null; C.redraw(); });
        up.append(el("i", null, "⬆️"), el("b", null, MS.sent ? "Going up…" : "Go up and bank " + g.h), el("small", null, "Safe for good. You start a new dive.")); go.append(el("i", null, "🤿"), el("b", null, "Keep diving"), el("small", null, "Next find: +" + N[2] + (g.x2 ? " ×2" : "") + ". " + (g.air ? "Your air tank covers one miss." : "A miss sends you up with " + Math.floor(g.h / 2) + "."))); up.disabled = !!MS.sent; row.append(up, go); body.append(row);
    } };
}

/* ---------- Game over ---------- */
/** The top of the Game over screen for this mode. tile(value, label) adds one number. Returns false to use the usual place and medal. */
export function done(card, m, tile) {
    const k = mode(), g = gsOf(m), big = (h, fig, line) => { card.append(el("h1", null, "Game over!")); const f = el("div", "pdonefig"); f.append(C.buddyEl(C.myLook(m), { size: 150, move: h ? "dance" : "cheer", loop: true })); if (fig) f.append(fig); card.append(f, el("p", "pbig", line)); };
    if (k === "grab") {
        const r = m.tm ? m.tm.rank : 1; big(r === 1, r <= 3 ? C.medal(r) : null, m.tm ? (r === 1 ? "The " + m.tm.nm + " win!" : r <= 3 ? "The " + m.tm.nm + " took " + C.ordinal(r) + " place" : "The " + m.tm.nm + " fought to the end!") : "Good game!");
        if (m.tm) tile(m.tm.c, "land points for your team"); tile(g.cap || 0, g.cap === 1 ? "land you took" : "lands you took"); tile(g.used || 0, g.used === 1 ? "troop you sent" : "troops you sent");
    } else if (k === "kraken") {
        const G = (ST.room && ST.room.g) || {}; const w = MC.crewLead(G); big(w > 0, null, w > 0 ? "The crew wins, " + G.kd + " to " + (G.sunk || 0) + "!" : w < 0 ? "The Kraken wins, " + G.sunk + " to " + (G.kd || 0) + ". Get it next time!" : "A tie, " + (G.kd || 0) + " to " + (G.sunk || 0) + "!"); tile(m.c, "points"); tile(g.f, "cannon shots"); tile(g.s, "shields raised"); tile(g.r, "repairs");
    } else {
        // A place only for the top 3; everyone else sees what they did well.
        const top = m.rank <= 3 && m.c > 0, g0 = (m.grow || [])[0]; big(top, top ? C.medal(m.rank) : null, top ? C.ordinal(m.rank) + " place" : g0 ? g0.t + "!" : "Good game!");
        tile(m.c, k === "reef" ? "shells earned" : "treasure banked");
        if (k === "reef") { const n = g.it.reduce((a, b) => a + b, 0); tile(n, n === 1 ? "creature in your reef" : "creatures in your reef"); } else { tile(g.best * MC.METERS + " m", "deepest dive"); if (g.end) tile("+" + g.end, "came up at the end"); }
    }
    return true;
}
/** Under the numbers: a Reef Builder keeps their finished reef to look at. */
export function doneExtra(card, m) {
    const solo = mode() === "reef" || mode() === "dive", l = (m.grow || []).slice(solo && !(m.rank <= 3 && m.c > 0) ? 1 : 0).slice(0, 3);
    if (l.length) { const w = el("div", "mdgrow"); l.forEach((x) => { const r = el("div"), t = el("span"); t.append(el("b", null, x.t), el("small", null, x.s)); r.append(el("i", null, x.i), t); w.append(r); }); card.append(w); }
    if (mode() === "reef") card.append(reefStrip(gsOf(m))); }
/** Leaving the game or starting another: forget the last one's picks. */
export function reset() { PN = null; Object.assign(MS, { sent: 0, sel: -1, n: 0, note: "", bad: false, res: null, coins: null, missId: "", efId: null }); }
export { calm };
