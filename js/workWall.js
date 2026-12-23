/* ==========================================
   Anchor Board — the live whiteboard wall, the teacher's side: a test or assignment (js/assignPage.js liveWall),
   Live notes and the bellringer (js/liveNotes.js liveWall), or Vault Raid (js/liveRoom.js liveWall).
   Dec 22 (phase 4 of the student screens audit): one screen with every student's work pad as they write, the question
   they are on, and who has gone quiet. Tap one to see it big, with the question, their saved answer and the key.
   It only reads: nothing here changes a student's page, work or score. In Live notes one pad can go up on the board, as
   it looked when it was tapped, with no name. How it is sent: js/wallCore.js.

   Open  → walls/{code}/on is written, and asg/{code}.wall tells students' pages to start sending.
   Close → walls/{code} is erased and the pages stop. If this computer sleeps or loses the connection, the server erases it.
========================================== */
import { rtdb } from "./roomsRt.js?v=4";
import { workCanvas } from "./workPic.js?v=1";
import { SDK, opsOf, linesOf, status, colsFor, sortTiles } from "./wallCore.js?v=3";
import { ico } from "./asgIcons.js?v=3";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem("anchorboard-wall-" + k); localStorage.setItem("anchorboard-wall-" + k, v); } catch (e) { /* ok */ } return null; };
const ORDERS = [["class", "Class order"], ["quiet", "Quiet first"], ["q", "By question"]];
let W = null;

/** The wall's own styles: in assign.html's head, and loaded here the first time the Remote opens it. */
function styles() {
    if (document.querySelector('link[href^="css/wall.css"]')) return Promise.resolve();
    return new Promise((r) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/wall.css?v=1"; l.onload = l.onerror = r; document.head.append(l); setTimeout(r, 3000); });
}
/** Close the wall if it is open (Live notes ended, or moved to another Remote). */
export const closeWall = () => { if (W) W.close(); };

/** o: { code, uid, period, title, hint(on), rows(), names(), spot(key, row), detail(key, row) } (js/assignPage.js liveWall).
    A row: { key, nm, ni, ids, sig, few, did, done, r }, and in Live notes also flag (what its tile says), k (the problem
    they should be on: a pad left from an earlier one isn't shown), wait (the words with no pad yet), img and at (the work they sent, and when),
    imgK (Vault Raid: the problem that work is for; it shows only while the pad has no lines for that problem).
    title can be a function; orders names the ones to offer; math(text) writes math; doneWord for the count on top;
    board: { on(key) -> what is up, show(key, img, sig), off() } adds Show on the board. live: true when the board follows the
    student's pad by itself (Vault Raid), so there is nothing to update; can() false when the board can't show work now. */
export async function openWall(o) {
    if (W) W.close(); await styles(); if (W) return;
    const ORDS = ORDERS.filter((x) => !o.orders || o.orders[x[0]]).map(([v, l]) => [v, (o.orders && o.orders[v]) || l]), title = () => (typeof o.title === "function" ? o.title() : o.title);
    const S = { R: null, db: null, un: [], pads: new Map(), seen: new Map(), sig: new Map(), opened: Date.now(), tiles: new Map(), big: "", order: ORDS.some((x) => x[0] === keep("order")) ? keep("order") : "class", hide: false, size: 0, up: false, wasUp: false, closed: false, asked: Date.now(), list: [], sortedAt: 0, bigSig: "", drawn: new Map() };
    const back = document.activeElement, box = el("div", "ww"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Live wall");
    const bar = el("header", "wwBar"), tt = el("div", "wwT"), sum = el("small", "wwSum", "Opening…"), tB = el("b", null, title()); tt.append(tB, sum);
    const ord = el("select", "wwOrd"); ord.setAttribute("aria-label", "Order"); ORDS.forEach(([v, l]) => ord.append(new Option(l, v))); ord.value = S.order; ord.onchange = () => { S.order = ord.value; keep("order", S.order); S.sortedAt = 0; draw(); };
    const less = btn("btn ghost sm wwSz", "−", () => size(1)), more = btn("btn ghost sm wwSz", "+", () => size(-1)); less.setAttribute("aria-label", "Smaller pads"); more.setAttribute("aria-label", "Bigger pads");
    const hide = btn("btn ghost sm", "Hide names", () => { S.hide = !S.hide; hide.setAttribute("aria-pressed", String(S.hide)); hide.textContent = S.hide ? "Show names" : "Hide names"; draw(); }); hide.setAttribute("aria-pressed", "false");
    const shut = btn("btn go sm wwX", "Close wall", () => close());
    const ctl = el("div", "wwCtl"); ctl.append(ord, less, more, hide, shut); bar.append(tt, ctl);
    const msg = el("p", "wwMsg"); msg.setAttribute("role", "status"); msg.hidden = true;
    const grid = el("div", "wwGrid"), none = el("p", "wwNone"), main = el("div", "wwMain"), big = el("section", "wwBig"); big.hidden = true; main.append(msg, grid, none);
    box.append(bar, main, big); document.body.append(box); document.body.classList.add("wwOn");
    const others = [...document.body.children].filter((x) => x !== box && !x.inert && x.tagName !== "SCRIPT"); others.forEach((x) => { x.inert = true; });
    shut.focus();
    const say = (t, again) => { msg.replaceChildren(document.createTextNode(t)); if (again) msg.append(" ", btn("btn go sm", "Open it again", () => { S.asked = Date.now(); claim(); })); msg.hidden = !t; };
    const base = () => colsFor(S.list.length, grid.clientWidth || innerWidth, main.clientHeight - 28);
    function size(by) { const now = Math.max(1, base() + S.size), next = Math.max(1, Math.min(8, now + by)); S.size += next - now; draw(); }

    // ---------- the connection ----------
    const root = () => S.R.ref(S.db, "walls/" + o.code);
    /** Open it: anything left from before goes, students' pages see "on" and send what is on their pads. */
    async function claim() {
        if (S.closed) return;
        try {
            await S.R.onDisconnect(root()).remove();
            await S.R.set(root(), { on: { o: o.uid, p: o.period, at: Date.now() } });
            if (S.closed) { S.R.remove(root()).catch(() => {}); return; }
            S.up = true; say(""); listen(); await o.hint(true);
        } catch (e) { S.up = false; say(/permission/i.test(String(e && (e.code || e.message))) ? "The live wall isn't turned on for this account." : "Couldn't open the live wall. Check the connection.", true); }
        draw();
    }
    let heard = false;
    function listen() {
        if (heard) return; heard = true;
        const put = (s) => { const id = s.key, v = s.val(), was = S.sig.get(id), g = v ? v.k + "|" + linesOf(v).length + "|" + (v.x || "") : ""; S.pads.set(id, v);
            if (was !== undefined && was !== g) S.seen.set(id, Date.now()); S.sig.set(id, g); soon(); };
        const r = S.R.ref(S.db, "walls/" + o.code + "/s");
        S.un.push(S.R.onChildAdded(r, put, () => {}), S.R.onChildChanged(r, put, () => {}), S.R.onChildRemoved(r, () => {}, () => {}),   // the last work seen stays up if the connection drops
            S.R.onValue(S.R.ref(S.db, "walls/" + o.code + "/on"), (s) => { if (s.val() || !S.up || !S.conn) return; S.up = false; say("The wall was closed on another screen.", true); }, () => {}));
    }
    (async () => {
        try { S.db = await rtdb(); if (!S.db) throw new Error("none"); S.R = await import(SDK); } catch (e) { say("The live wall can't be reached right now. Check the connection."); return; }
        if (S.closed) return;
        S.un.push(S.R.onValue(S.R.ref(S.db, ".info/connected"), (s) => {
            S.conn = s.val() === true; if (S.closed) return;
            if (S.conn) { S.wasUp = true; claim(); } else if (S.wasUp) { S.up = false; say("Connection lost. The wall comes back on its own."); }
        }));
    })();

    // ---------- what it shows ----------
    let qT = 0; const soon = () => { if (!qT) qT = setTimeout(() => { qT = 0; draw(); }, 250); };
    const padOf = (r) => { let best = null; r.ids.forEach((id) => { const v = S.pads.get(id); if (v && (r.k === undefined || v.k === r.k || v.off) && (!best || (+v.a || 0) > (+best.v.a || 0))) best = { id, v }; }); return best; };
    const lastDid = new Map();
    /** They sent their work and then went on writing (Change my answer): the pad is newer than what they sent. */
    const since = (r, p) => (S.seen.get(p.id) || 0) > (r.at || 0) + 4000;
    function look() {
        const now = Date.now(), rows = o.rows();
        S.list = rows.filter((r) => r.ids.length).map((r, j) => {
            const p = padOf(r), was = lastDid.get(r.key); if (was && was.s !== r.sig) was.at = now; lastDid.set(r.key, { s: r.sig, at: was ? was.at : 0 });   // saving an answer counts as working
            const seen = Math.max(p ? S.seen.get(p.id) || 0 : 0, lastDid.get(r.key).at), [st, words] = status({ done: r.done, pad: p && p.v, seen, opened: S.opened, now, flag: r.flag && !(p && r.flag[0] === "done" && since(r, p)) ? r.flag : null, wait: r.wait }), sp = p ? o.spot(p.v.k, r.r) : { k: -1, label: "" };
            return { r, key: r.key, nm: S.hide ? "Student " + (j + 1) : r.nm, p, st, words, seen, k: sp.k, label: sp.label };
        });
        // Answers are coming in but no pad is: the assignment was saved from another tab, which took the mark off. Put it back.
        if (S.up && now - S.asked > 120000 && S.list.some((x) => !x.p && !x.r.done && lastDid.get(x.key).at > S.asked)) { S.asked = now; o.hint(true).catch(() => {}); }
        const on = new Set(rows.filter((r) => r.ids.length).map((r) => r.ni)), left = o.names().filter((nm, i) => nm && !on.has(i));
        return left;
    }
    const padNow = (x) => (x.p && (x.r.k === undefined || x.p.v.k === x.r.k) ? x.p.v : null);
    const picSig = (x) => x.p.id + "|" + S.sig.get(x.p.id);
    /** What they sent, math tools and all, until they write more. */
    const sentImg = (x) => (x.r.img && !(x.r.imgK && padNow(x) && (padNow(x).k !== x.r.imgK || linesOf(padNow(x)).length)) && !(padNow(x) && since(x.r, x.p)) ? x.r.img : "");
    /** This student's work as one picture for the board, and what it was made from. Null with nothing drawn. */
    function shot(x) {
        const img = sentImg(x); if (img) return { img, sig: "img|" + x.r.at };
        const v = padNow(x), c = v ? workCanvas(opsOf(v)) : null; if (!c) return null;
        let u = c.toDataURL("image/png"); if (u.length > 600000) u = c.toDataURL("image/jpeg", 0.8);
        return { img: u, sig: picSig(x) };
    }
    function picture(host, x, wide) {
        const v = padNow(x), sent = sentImg(x), g = sent ? "img|" + x.r.at + "|" + wide : v ? picSig(x) + "|" + wide : "none"; if (host.dataset.g === g) return; host.dataset.g = g;
        if (sent) { const im = el("img"); im.src = sent; im.alt = ""; host.replaceChildren(im); return; }
        const c = v ? workCanvas(opsOf(v)) : null, bits = []; if (c) { c.setAttribute("aria-hidden", "true"); if (wide) c.style.width = "min(100%, " + c.width * 2 + "px)"; bits.push(c); }
        if (v && v.x) bits.push(el("p", "wwTx", "Typed: " + v.x)); if (!bits.length) bits.push(el("span", "wwE", v ? "No work yet" : "")); host.replaceChildren(...bits);
    }
    function fewIn(e, r) { const g = (r.ok || "") + "|" + r.few; if (e.dataset.g === g) return; e.dataset.g = g; e.className = r.ok || ""; e.replaceChildren(o.math ? o.math(r.few) : r.few); }
    function tile(x) {
        let t = S.tiles.get(x.key);
        if (!t) { const b = btn("wwTile", null, () => openBig(x.key)), h = el("span", "wwH"), nm = el("b"), q = el("span", "wwQn"), pic = el("span", "wwPic"), f = el("span", "wwF"), did = el("span"), st = el("span", "wwSt"); h.append(nm, q); f.append(did, st); b.append(h, pic, f); t = { b, nm, q, pic, did, st }; S.tiles.set(x.key, t); }
        const set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
        set(t.nm, x.nm); set(t.q, x.label); t.q.hidden = !x.label; fewIn(t.did, x.r); set(t.st, x.words); t.b.classList.toggle("brd", !!o.board && !!o.board.on(x.key)); if (t.b.dataset.st !== x.st) t.b.dataset.st = x.st; picture(t.pic, x, false); return t.b;
    }
    function draw() {
        if (S.closed) return;
        const left = look(), n = S.list.length, c = (st) => S.list.filter((x) => x.st === st).length, bits = [o.period + " period", n + (n === 1 ? " student in" : " students in")];
        if (c("done")) bits.push(c("done") + " " + (o.doneWord || "turned in")); if (c("help")) bits.push(c("help") + " stuck"); if (c("quiet")) bits.push(c("quiet") + " quiet"); const s = bits.join(" · "); if (sum.textContent !== s) sum.textContent = s; const tt1 = title(); if (tB.textContent !== tt1) tB.textContent = tt1;
        grid.style.setProperty("--cols", Math.max(1, base() + S.size));
        // Tiles move at most every 10 seconds, so one doesn't slide away under a tap.
        const now = Date.now(), tiles = S.list.map(tile), have = new Set(tiles); [...grid.children].forEach((e) => { if (!have.has(e)) e.remove(); });
        if (now - S.sortedAt > 10000 || grid.children.length !== tiles.length) { S.sortedAt = now; sortTiles(S.list, S.order).forEach((x, i) => { const b = S.tiles.get(x.key).b; if (grid.children[i] !== b) grid.insertBefore(b, grid.children[i] || null); }); }
        const t = !n ? "No one is in yet. Students show here when they open code " + o.code + "." : left.length ? (S.hide ? left.length + " not in yet" : "Not in yet: " + left.join(", ")) : ""; if (none.textContent !== t) none.textContent = t;
        if (S.big) drawBig();
    }
    // ---------- one student, big ----------
    function openBig(key) { S.big = key; S.bigSig = ""; big.hidden = false; main.inert = true; drawBig(); const b = big.querySelector(".wwBack"); if (b) b.focus(); }
    function closeBig() { const t = S.tiles.get(S.big); S.big = ""; big.hidden = true; main.inert = false; big.replaceChildren(); if (t) t.b.focus(); }
    function step(by) { const l = sortTiles(S.list, S.order), i = l.findIndex((x) => x.key === S.big); if (l.length) { S.big = l[(i + by + l.length) % l.length].key; S.bigSig = ""; drawBig(); } }
    function drawBig() {
        const x = S.list.find((y) => y.key === S.big); if (!x) return closeBig();
        const v = padNow(x), g = [x.key, x.nm, v ? v.k : "", x.r.k || "", x.r.sig, x.r.did].join("|");
        if (g !== S.bigSig) {
            S.bigSig = g; const focus = document.activeElement && big.contains(document.activeElement) ? document.activeElement.dataset.f : "";
            const h = el("div", "wwBigH"), b0 = btn("btn ghost sm wwBack", null, closeBig), pv = btn("btn ghost sm", null, () => step(-1)), nx = btn("btn ghost sm", null, () => step(1));
            b0.append(ico("back", 16), "All students"); pv.append("‹ Previous"); nx.append("Next ›"); pv.setAttribute("aria-label", "Previous student"); nx.setAttribute("aria-label", "Next student"); b0.dataset.f = "b"; pv.dataset.f = "p"; nx.dataset.f = "n";
            h.append(b0, el("b", "wwBigN", x.nm), el("span", "wwQn", x.label), el("span", "wwBigD", x.r.did), el("span", "wwSt"), el("span", "wwGrow"), pv, nx); h.querySelector(".wwQn").hidden = !x.label;
            const info = el("div", "wwInfo"); if (v || x.r.k) info.append(o.detail(v ? v.k : x.r.k, x.r.r)); const pic = el("div", "wwPic wwPicB"); const bd = el("div", "wwBoard"); if (o.board) h.append(bd); big.replaceChildren(h, info, pic);
            if (focus) { const f = big.querySelector('[data-f="' + focus + '"]'); if (f) f.focus(); }
        }
        big.dataset.st = x.st; big.querySelector(".wwBigH .wwSt").textContent = x.words; picture(big.querySelector(".wwPicB"), x, true); if (o.board) boardBtns(x);
    }
    /** Show on the board: the work as it is now, with no name. What goes up stays as it was until Update the board. */
    function boardBtns(x) {
        const bd = big.querySelector(".wwBoard"), up = o.board.on(x.key), v = padNow(x), now = o.board.live ? up : sentImg(x) ? "img|" + x.r.at : v ? picSig(x) : "", has = (!!sentImg(x) || !!(v && linesOf(v).length)) && (!o.board.can || o.board.can()), g = [up, up && up !== now, has, S.busy].join("|"); if (bd.dataset.g === g) return; bd.dataset.g = g;
        const f = document.activeElement && bd.contains(document.activeElement), put = async () => { const s = shot(x); if (!s || S.busy) return; S.busy = true; draw(); try { await o.board.show(x.key, s.img, s.sig); say(""); } catch (e) { say("Couldn't put it on the board. Check the connection."); } S.busy = false; draw(); };
        bd.replaceChildren(); const add = (cls, t, fn) => { const b = btn(cls, t, fn); b.disabled = !!S.busy; bd.append(b); return b; };
        if (up) { if (has && up !== now) add("btn go sm", "Update the board", put); add("btn ghost sm", "Take it off the board", () => { o.board.off(); draw(); }); }
        else { const b = add("btn go sm", "Show on the board", put); b.disabled = b.disabled || !has; b.title = o.board.live ? "The board shows this work as they write, with no name." : "The board shows this work with no name."; }
        if (f) { const b = bd.querySelector("button:not(:disabled)"); if (b) b.focus(); }
    }
    const key = (e) => {
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (S.big) closeBig(); else close(); }
        else if (S.big && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); e.stopPropagation(); step(e.key === "ArrowRight" ? 1 : -1); }
        else if (o.board) e.stopPropagation();   // the Remote's own keys (arrows, Space) don't move the lesson behind the wall
    };
    document.addEventListener("keydown", key, true); const rs = () => soon(); addEventListener("resize", rs); const every = setInterval(draw, 2000);
    const bye = () => close(); addEventListener("pagehide", bye);
    function close() {
        if (S.closed) return; S.closed = true; W = null; clearInterval(every); clearTimeout(qT); document.removeEventListener("keydown", key, true); removeEventListener("resize", rs); removeEventListener("pagehide", bye);
        S.un.forEach((f) => f()); if (S.R && S.up) { S.R.remove(root()).catch(() => {}); S.R.onDisconnect(root()).cancel().catch(() => {}); } o.hint(false).catch(() => {});
        others.forEach((x) => { x.inert = false; }); box.remove(); document.body.classList.remove("wwOn"); if (back && back.isConnected) back.focus();
    }
    W = { close }; draw();
}
