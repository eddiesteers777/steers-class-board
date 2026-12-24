/* ==========================================
   Anchor Board — what a game at the Game Table looks like (Dec 24 2026): the chess and checkers board, the four in a row rack, and the cards.
   Every piece and card is drawn here by Anchor Board. No other set's artwork is used.

   A face: { el, jump(pos), show(before, ply) -> done moving, let(moves or null) what the student may do now, hint(m), end(pos, over), key(e) }.
   o: { el, btn, me (my seat), play(i), calm, sfx(k) }. play(i): the student made move i. A face never decides anything: js/tableCore.js does.
========================================== */
import * as G from "./tableGames.js?v=1";
import { sqName, cardName, suitName } from "./tableCore.js?v=1";

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const svg = (box, h, cls) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); s.innerHTML = h; return s; };

/* ---------- chess pieces: one shape each, on a 45 by 45 square ---------- */
const FOOT = '<path d="M10.500 40.500h24v-2.700c0-1.700-1.300-2.800-3-2.800h-18c-1.700 0-3 1.100-3 2.800z"/>';
const MAN = [null,
    '<path d="M16.500 35c.9-6.500 3.200-9 3.700-13.500h4.600c.5 4.500 2.800 7 3.700 13.500z"/><path d="M16.800 21.800c0-1.200 1.200-2 2.500-2h6.400c1.300 0 2.500.8 2.500 2s-1.200 2-2.500 2h-6.400c-1.300 0-2.500-.8-2.500-2z"/><circle cx="22.500" cy="14" r="6"/>',
    '<path d="M14.300 35c-.3-7 5.400-9.800 6.200-14.600-1.900 1.900-4.300 2.200-5.700 3.500-1 .9-1.500 2.400-2.900 2.500-1.700.1-3.100-1.700-3.100-3.400 0-2.300 3.200-5.200 4.400-8 .9-2 .6-3.700 1.600-5.400l2.200 2.500c.9-1 1.300-2.500 2.500-3.700l1.800 3.300c8.400 1.300 12.100 8.900 11.900 23.300z"/><circle cx="17.300" cy="16" r="1.300" class="cut"/><path d="M25.500 15.500c3 2.500 4.300 7 4.300 13" class="line"/>',
    '<path d="M16.200 35c.8-4 2.700-5.500 3-8.500h6.600c.3 3 2.200 4.500 3 8.500z"/><path d="M22.500 9c5 3.800 7.600 7.400 7.600 11 0 3.200-2 5.300-4.300 6.500h-6.600c-2.300-1.200-4.300-3.300-4.300-6.500 0-3.600 2.600-7.200 7.600-11z"/><circle cx="22.500" cy="6.800" r="2.500"/><path d="M22.500 14.500v8M18.700 18h7.600" class="line"/>',
    '<path d="M14.500 35 16 19.500h13L30.500 35z"/><path d="M12.500 8.500h4.700v3h3.100v-3h4.400v3h3.100v-3h4.700v8.300c0 1.500-1.200 2.700-2.700 2.700H15.200c-1.500 0-2.700-1.200-2.700-2.700z"/><path d="M16.200 23.500h12.600" class="line"/>',
    '<path d="M15 35c.5-3.500 1.800-5 1.800-8h11.400c0 3 1.300 4.500 1.800 8z"/><path d="m10.500 14 5.300 13h13.400l5.300-13-6.600 6-1.900-9.500-3.500 8.500-3.500-8.500-1.900 9.500z"/><circle cx="10.300" cy="12.300" r="2.100"/><circle cx="18.600" cy="8.700" r="2.100"/><circle cx="26.400" cy="8.700" r="2.100"/><circle cx="34.700" cy="12.300" r="2.100"/>',
    '<path d="M15 35c.4-3.300 1.500-4.500 1.500-7h12c0 2.500 1.100 3.700 1.500 7z"/><path d="M22.500 14.500c2-2.300 11.500-2.600 11.500 4.500 0 4.200-3.500 6.500-5.500 9h-12c-2-2.500-5.500-4.800-5.500-9 0-7.100 9.500-6.800 11.500-4.500z"/><path d="M21 4.500h3v2.700h2.800v2.900H24v4.200h-3v-4.200h-2.800V7.200H21z"/><path d="M22.500 16v10" class="line"/>'];
export const chessPiece = (v) => svg("4 1 37 41.500", FOOT + MAN[Math.abs(v)], "tbman " + (v > 0 ? "lt" : "dk"));
const NAME = ["", "pawn", "knight", "bishop", "rook", "queen", "king"];
const CROWN = '<path d="m11 29-2.200-13 7 5.200L20 12l4.200 9.200 7-5.200L29 29z"/><path d="M11.500 31.500h17"/>';

/* ---------- chess and checkers: 64 squares, and the pieces over them ---------- */
export function gridFace(o, chess) {
    const { el } = o, root = el("div", "tbgrid " + (chess ? "chess" : "checkers")), cells = [], men = new Map(), layer = el("div", "tbmen"), pick = el("div", "tbpick"), flip = o.me === 1;
    const seen = (q) => (flip ? 63 - q : q), wide = (i) => G.rowOf(i) * 8 + G.colOf(i), to64 = chess ? (q) => q : wide; let moves = null, from = -1, path = [], pos = null, focus = 60, drag = null;
    root.setAttribute("role", "grid"); root.setAttribute("aria-label", chess ? "Chess board" : "Checkers board");
    for (let i = 0; i < 64; i++) { const q = seen(i), c = el("button", "tbsq " + (((q >> 3) + q) & 1 ? "d" : "l")); c.type = "button"; c.tabIndex = -1; c.dataset.q = q; c.onclick = () => tap(q); if (chess) { if (i % 8 === 0) c.append(el("i", "tbr", String(8 - (q >> 3)))); if (i > 55) c.append(el("i", "tbf", "abcdefgh"[q & 7])); } cells[q] = c; root.append(c); }
    root.append(layer, pick); pick.hidden = true; const put = (e, q) => { const i = seen(q); e.style.transform = "translate(" + (i & 7) * 100 + "%," + (i >> 3) * 100 + "%)"; };
    function make(v) { const e = el("div", "tbp " + (v > 0 ? "s0" : "s1")); skin(e, v); return e; }
    function skin(e, v) { e.replaceChildren(chess ? chessPiece(v) : disc(v)); }
    const disc = (v) => { const d = el("span", "tbdisc"); d.append(el("i")); if (Math.abs(v) === 2) d.append(svg("4 8 32 27", CROWN, "tbcrown")); return d; };
    const list = (p) => p.b.map((v, i) => [to64(i), v]).filter(([, v]) => v);
    function jump(p) { pos = p; men.clear(); layer.textContent = ""; for (const [q, v] of list(p)) { const e = make(v); put(e, q); men.set(q, e); layer.append(e); } marks(null); clear(); label(); }
    function label() { const has = new Map(list(pos)); cells.forEach((c, q) => { const v = has.get(q); c.setAttribute("aria-label", (chess ? sqName(q) : "Row " + (8 - (q >> 3)) + ", column " + ((q & 7) + 1)) + ", " + (v ? (v > 0 === (o.me === 0) ? "your " : "their ") + (chess ? NAME[Math.abs(v)] : Math.abs(v) === 2 ? "king" : "piece") : "empty")); }); }
    function marks(l) { cells.forEach((c) => c.classList.remove("was", "check")); if (l) l.forEach((q) => cells[q].classList.add("was")); if (chess && pos && G.inCheck(pos)) cells[G.kingAt(pos.b, pos.turn)].classList.add("check"); }
    const slide = (e, q, ms) => { e.classList.add("up"); e.style.transitionDuration = ms + "ms"; put(e, q); return wait(ms + 20).then(() => e.classList.remove("up")); }, gone = (q) => { const e = men.get(q); if (!e) return; men.delete(q); e.classList.add("off"); setTimeout(() => e.remove(), 260); };
    async function show(was, ply) {
        clear(); const m = ply.m, ms = o.calm ? 0 : 260, f = to64(m.f), e = men.get(f); if (!e) { jump(ply.pos); return; } men.delete(f); let end = f;
        if (chess) {
            end = m.t; await slide(e, m.t, ms); const hit = m.e ? m.t + (ply.seat ? -8 : 8) : m.t, took = men.has(hit); gone(hit); men.set(m.t, e); if (m.c) { const r = m.f & 56, a = r + (m.c === 1 ? 7 : 0), z = r + (m.c === 1 ? 5 : 3), k = men.get(a); if (k) { men.delete(a); men.set(z, k); await slide(k, z, ms * 0.7); } }
            if (m.p) skin(e, ply.pos.b[m.t]); o.sfx(took ? "hitwood" : "place");
        } else { for (let i = 0; i < m.p.length; i++) { end = to64(m.p[i]); await slide(e, end, ms); if (m.x.length) { gone(to64(m.x[i])); o.sfx("hitwood"); } else o.sfx("place"); } men.set(end, e); if (ply.pos.up) { skin(e, ply.pos.b[m.p[m.p.length - 1]]); e.classList.add("new"); o.sfx("streak"); } }
        pos = ply.pos; marks([f, end]); label();
    }
    /* ---------- the student's move: tap a piece, then where it goes ---------- */
    const steps = (m) => (chess ? [m.t] : m.p.map(to64)), of = () => (moves || []).map((m, i) => ({ m, i })).filter(({ m }) => to64(m.f) === from && path.every((q, j) => steps(m)[j] === q));
    function clear() { from = -1; path = []; pick.hidden = true; cells.forEach((c) => c.classList.remove("sel", "to", "take", "hint")); }
    function lit() {
        cells.forEach((c) => c.classList.remove("sel", "to", "take", "hint")); if (from < 0) return; cells[path.length ? path[path.length - 1] : from].classList.add("sel"); const has = new Set(list(pos).map(([q]) => q));
        for (const { m } of of()) { const q = steps(m)[path.length]; if (q != null) cells[q].classList.add("to", ...(has.has(q) || m.e || (m.x && m.x.length) ? ["take"] : [])); }
    }
    function tap(q) {
        if (drag && drag.done) { drag = null; return; } if (!moves) { if (o.idle) o.idle(); return; }
        if (from >= 0 && !path.length && q === from) { clear(); return; }
        const next = from >= 0 ? of().filter(({ m }) => steps(m)[path.length] === q) : [];
        if (next.length) {
            path.push(q); if (chess && next.length > 1) { choose(next, q); return; } let l = of(); while (l.length > 1 && new Set(l.map(({ m }) => steps(m)[path.length])).size === 1 && steps(l[0].m)[path.length] != null) { path.push(steps(l[0].m)[path.length]); l = of(); }
            if (l.length === 1) { const i = l[0].i; clear(); o.play(i); } else lit(); return;   // a jump with two ways to go on: tap the next one too
        }
        path = []; if (moves.some((m) => to64(m.f) === q)) { from = q; o.sfx("tap"); lit(); } else { const had = from >= 0; clear(); const mine = list(pos).find(([x, v]) => x === q && v > 0 === (o.me === 0)); if (mine && o.why) o.why(chess ? (G.inCheck(pos) ? "You're in check. Move your king, block, or take the piece that attacks it." : "That " + NAME[Math.abs(mine[1])] + " can't move right now.") : moves[0].x.length ? "You have a jump, and a jump has to be taken." : "That piece can't move right now."); else if (had) o.sfx("tap"); }
    }
    function choose(l, q) { pick.textContent = ""; l.forEach(({ m, i }) => { const b = o.btn("tbpk", null, () => { clear(); o.play(i); }); b.append(chessPiece(o.me ? -m.p : m.p)); b.setAttribute("aria-label", "Make it a " + NAME[m.p]); pick.append(b); }); pick.style.setProperty("--c", String(Math.min(4, seen(q) & 7))); pick.hidden = false; pick.firstChild.focus({ preventScroll: true }); }
    /* Drag works too: press a piece, let go over a square. */
    root.addEventListener("pointerdown", (e) => { const c = e.target.closest && e.target.closest(".tbsq"); drag = null; if (!c || e.button > 0 || !moves) return; const q = +c.dataset.q; if (!moves.some((m) => to64(m.f) === q)) return; drag = { q, x: e.clientX, y: e.clientY, e: men.get(q), on: false }; });
    root.addEventListener("pointermove", (e) => { const d = drag; if (!d || d.done || !d.e) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.on) { if (Math.hypot(dx, dy) < 8) return; d.on = true; try { root.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } from = d.q; path = []; lit(); d.e.classList.add("drag"); } const i = seen(d.q); d.e.style.transform = "translate(calc(" + (i & 7) * 100 + "% + " + dx + "px),calc(" + (i >> 3) * 100 + "% + " + dy + "px))"; });
    const drop = (e) => { const d = drag; if (!d || !d.on) { if (d && !d.on) drag = null; return; } d.e.classList.remove("drag"); put(d.e, d.q); const r = root.getBoundingClientRect(), c = Math.floor(((e.clientX - r.left) / r.width) * 8), w = Math.floor(((e.clientY - r.top) / r.height) * 8), q = c >= 0 && c < 8 && w >= 0 && w < 8 ? seen(w * 8 + c) : -1; drag = null; if (q >= 0 && q !== d.q && of().some(({ m }) => steps(m)[0] === q)) tap(q); else clear(); drag = { done: true }; setTimeout(() => { drag = null; }, 60); };
    root.addEventListener("pointerup", drop); root.addEventListener("pointercancel", () => { if (drag && drag.on) { drag.e.classList.remove("drag"); put(drag.e, drag.q); clear(); } drag = null; });
    const stop = (q) => { cells[focus].tabIndex = -1; focus = q; cells[q].tabIndex = 0; }; stop(seen(60));
    root.addEventListener("focusin", (e) => { if (e.target.dataset && e.target.dataset.q) stop(+e.target.dataset.q); });
    return { el: root, jump, show, end() { moves = null; clear(); }, let(l) { moves = l; root.classList.toggle("go", !!l); if (!l) clear(); else cells.forEach((c, q) => c.classList.toggle("can", !chess && l[0].x.length > 0 && l.some((m) => to64(m.f) === q))); if (!l) cells.forEach((c) => c.classList.remove("can")); },
        hint(m) { clear(); cells[to64(m.f)].classList.add("hint"); steps(m).forEach((q) => cells[q].classList.add("hint")); },
        key(e) { const d = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === "Escape" && from >= 0) { clear(); return true; } if (!d || !root.contains(document.activeElement)) return false; const i = seen(focus), n = i + d; if (n < 0 || n > 63 || (Math.abs(d) === 1 && n >> 3 !== i >> 3)) return true; stop(seen(n)); cells[focus].focus({ preventScroll: true }); return true; } };
}

/* ---------- four in a row: seven slots over a rack ---------- */
export function fourFace(o) {
    const { el } = o, wrap = el("div", "tbfour"), rack = el("div", "tbrack"), back = el("div", "tbdrops"), front = el("div", "tbfront"), cols = []; let moves = null; wrap.setAttribute("role", "group"); wrap.setAttribute("aria-label", "Four in a row rack");
    for (let i = 0; i < 42; i++) front.append(el("i")); const chips = [], chip = (s) => { const d = el("div", "tbchip s" + s); d.append(el("i")); return d; }, at = (e, q) => { e.style.setProperty("--x", Math.floor(q / 6)); e.style.setProperty("--y", 5 - (q % 6)); };
    for (let c = 0; c < 7; c++) { const b = o.btn("tbcol", null, () => { if (!moves) { if (o.idle) o.idle(); return; } const i = moves.indexOf(c); if (i < 0) { if (o.why) o.why("That column is full."); return; } o.play(i); }); b.append(chip(o.me)); b.firstChild.classList.add("ghost"); cols.push(b); }
    rack.append(back, front, ...cols); wrap.append(rack);
    const label = (p) => cols.forEach((b, c) => { const l = [0, 1, 2, 3, 4, 5].map((r) => p.b[c * 6 + r]).filter(Boolean).map((v) => (v === o.me + 1 ? "yours" : "theirs")); b.setAttribute("aria-label", "Column " + (c + 1) + (l.length ? ", from the bottom: " + l.join(", ") : ", empty")); });
    const jump = (p) => { back.textContent = ""; chips.length = 0; p.b.forEach((v, q) => { if (!v) return; const e = chip(v - 1); at(e, q); chips[q] = e; back.append(e); }); label(p); };
    return { el: wrap, jump, async show(was, ply) { cols.forEach((b) => b.classList.remove("hint")); const q = ply.pos.last, e = chip(ply.seat), n = 6 - (q % 6), ms = o.calm ? 0 : 130 + n * 65; at(e, q); chips.forEach((x) => x && x.classList.remove("last")); e.classList.add("last"); chips[q] = e; e.style.setProperty("--n", n); e.style.animationDuration = ms + "ms"; if (!o.calm) e.classList.add("fall"); back.append(e); await wait(ms); o.sfx("place"); label(ply.pos); },
        let(l) { moves = l; wrap.classList.toggle("go", !!l); cols.forEach((b, c) => { b.classList.toggle("full", !!l && !l.includes(c)); }); }, hint(m) { cols.forEach((b, c) => b.classList.toggle("hint", c === m)); }, end(p) { moves = null; const l = G.fourLine(p); if (l) { rack.classList.add("won"); l.forEach((q) => chips[q] && chips[q].classList.add("line")); } },
        key(e) { const c = cols.indexOf(document.activeElement); if (/^[1-7]$/.test(e.key)) { cols[+e.key - 1].click(); return true; } if (c >= 0 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { cols[(c + (e.key === "ArrowLeft" ? 6 : 1)) % 7].focus({ preventScroll: true }); return true; } return false; } };
}

/* ---------- cards ---------- */
const SUIT = ['<path d="M12 2.500a4.400 4.400 0 0 1 3.500 7.100 4.400 4.400 0 1 1-2.300 7.300c.2 1.700.9 3.200 2.200 4.600H8.600c1.300-1.400 2-2.900 2.200-4.600a4.400 4.400 0 1 1-2.300-7.300A4.400 4.400 0 0 1 12 2.500z"/>', '<path d="M12 2 19.500 12 12 22 4.500 12z"/>', '<path d="M12 21.500C5 16 2 12.500 2 8.500c0-3 2.200-5 4.800-5 2.200 0 4 1.200 5.200 3.300 1.200-2.100 3-3.300 5.200-3.300 2.600 0 4.800 2 4.800 5 0 4-3 7.500-10 13z"/>', '<path d="M12 2c4.500 5 9 8 9 12.300 0 2.700-2 4.400-4.300 4.400-1.500 0-2.700-.6-3.500-1.700.2 1.900.9 3.300 2.200 4.500H8.600c1.300-1.200 2-2.600 2.200-4.500-.8 1.100-2 1.700-3.500 1.700C5 18.700 3 17 3 14.300 3 10 7.500 7 12 2z"/>'];
export const suitPic = (n, cls) => svg("0 0 24 24", SUIT[n], "tbsuit " + (n === 1 || n === 2 ? "red" : "ink") + (cls ? " " + cls : ""));
/** The face of a card. An eight wears a gold edge, because it goes on anything. */
export function cardEl(el, c, tag = "div") { const e = el(tag, "tbcard" + (G.rankOf(c) === G.EIGHT ? " wild" : "") + (G.rankOf(c) > 9 ? " court" : "") + (G.suitOf(c) === 1 || G.suitOf(c) === 2 ? " red" : "")), k = el("span", "tbk"), r = G.RANKS[G.rankOf(c)]; k.append(el("b", null, r), suitPic(G.suitOf(c))); const mid = el("span", "tbmid"); if (G.rankOf(c) > 9) mid.append(el("b", null, r)); mid.append(suitPic(G.suitOf(c))); e.append(k, mid); return e; }
export const backEl = (el) => { const e = el("div", "tbcard back"); e.append(svg("0 0 40 56", '<rect x="3.500" y="3.500" width="33" height="49" rx="4" fill="none"/><circle cx="20" cy="28" r="9.500" fill="none"/><path d="M20 21v14M16 25h8M14.500 30c.5 3.500 2.500 5 5.500 5s5-1.500 5.500-5" fill="none"/>')); return e; };
export function cardFace(o) {
    const { el } = o, root = el("div", "tbcards"), foe = el("div", "tbhand foe"), mid = el("div", "tbpile"), mine = el("div", "tbhand mine"), stock = o.btn("tbstock", null, () => draw()), pile = el("div", "tbtop"), names = el("div", "tbnames"), pass = o.btn("pbtn go tbpass", "Pass", () => go((m) => m.x)); let moves = null, pos = null, hinted = null;
    root.setAttribute("role", "group"); root.setAttribute("aria-label", "Crazy Eights"); names.hidden = true; pass.hidden = true; mid.append(stock, pile, pass); root.append(foe, mid, mine, names); const go = (f) => { const i = moves ? moves.findIndex(f) : -1; if (i >= 0) o.play(i); return i >= 0; };
    function draw() { if (!moves) { if (o.idle) o.idle(); return; } if (!go((m) => m.d) && o.why) o.why("No cards left to draw."); }
    function paint(p, fresh = -1) {
        pos = p; const them = p.h[1 - o.me], me = p.h[o.me], W = root.clientWidth || 800, spread = (box, n) => { const one = box.firstChild ? box.firstChild.offsetWidth : 0; if (n < 2 || !one) return; const rows = box === mine && W < 620 && n > 7 ? 2 : 1, per = Math.ceil(n / rows), gap = Math.min(8, (box.clientWidth - 8 - one * per) / Math.max(1, per - 1)); box.style.setProperty("--gap", gap + "px"); box.style.setProperty("--per", per); [...box.children].forEach((c, i) => { c.style.marginLeft = i % per ? gap + "px" : "0"; }); };
        foe.replaceChildren(...them.map(() => backEl(el))); foe.setAttribute("aria-label", "They hold " + them.length + (them.length === 1 ? " card" : " cards")); foe.setAttribute("role", "img");
        mine.replaceChildren(...me.map((c) => { const b = cardEl(el, c, "button"); b.type = "button"; b.dataset.c = c; b.setAttribute("aria-label", cardName(c)); if (c === fresh) b.classList.add("new"); b.onclick = () => tap(c); return b; }));
        pile.replaceChildren(cardEl(el, p.top)); if (G.rankOf(p.top) === G.EIGHT) { const s = el("span", "tbnow"); s.append(el("em", null, "Play"), suitPic(p.suit)); pile.append(s); } pile.setAttribute("role", "img"); pile.setAttribute("aria-label", "Top card: " + cardName(p.top) + (G.rankOf(p.top) === G.EIGHT ? ". Play " + suitName(p.suit) : ""));
        stock.replaceChildren(p.st.length ? backEl(el) : el("span", "tbnone")); stock.append(el("b", null, p.st.length ? "Draw" : "Empty"), el("small", null, p.st.length + " left")); stock.setAttribute("aria-label", p.st.length ? "Draw a card. " + p.st.length + " left" : "No cards left to draw"); lit(); requestAnimationFrame(() => { spread(foe, them.length); spread(mine, me.length); });
    }
    const lit = () => { const can = new Set((moves || []).filter((m) => m.c != null).map((m) => m.c)); [...mine.children].forEach((b) => { b.classList.toggle("can", can.has(+b.dataset.c)); b.classList.toggle("no", !!moves && !can.has(+b.dataset.c)); b.classList.toggle("hint", !!hinted && hinted.c === +b.dataset.c); }); stock.classList.toggle("can", !!moves && !can.size && moves.some((m) => m.d)); stock.classList.toggle("hint", !!hinted && !!hinted.d); pass.hidden = !(moves && moves.some((m) => m.x)); };
    function tap(c) { names.hidden = true; if (!moves) { if (o.idle) o.idle(); return; } const l = moves.map((m, i) => ({ m, i })).filter(({ m }) => m.c === c); if (!l.length) { if (o.why) o.why("Match the " + (G.rankOf(pos.top) === G.EIGHT ? "suit: " + suitName(pos.suit) : "suit or the number") + ", or play an 8."); return; } if (l.length === 1) { o.play(l[0].i); return; } names.replaceChildren(el("b", null, "Name the suit"), ...l.map(({ m, i }) => { const b = o.btn("tbsn", null, () => { names.hidden = true; o.play(i); }); b.append(suitPic(m.s), el("span", null, suitName(m.s)[0].toUpperCase() + suitName(m.s).slice(1))); return b; })); names.hidden = false; names.children[1].focus({ preventScroll: true }); }
    window.addEventListener("resize", () => { if (pos && root.isConnected) paint(pos); });
    return { el: root, jump: (p) => paint(p), async show(was, ply) { hinted = null; names.hidden = true; const m = ply.m; if (m.d) { const got = ply.pos.h[ply.seat].find((c) => !was.h[ply.seat].includes(c)); paint(ply.pos, ply.seat === o.me ? got : -1); o.sfx("tap"); await wait(o.calm ? 0 : 240); } else if (m.x) { paint(ply.pos); } else { paint(ply.pos); pile.classList.remove("in", "from"); void pile.offsetWidth; pile.classList.add("in"); if (ply.seat !== o.me) pile.classList.add("from"); o.sfx("place"); await wait(o.calm ? 0 : 320); } },
        let(l) { moves = l; root.classList.toggle("go", !!l); if (!l) { names.hidden = true; hinted = null; } lit(); }, hint(m) { hinted = m; lit(); }, end() { moves = null; lit(); }, key(e) { if (e.key === "Escape" && !names.hidden) { names.hidden = true; return true; } if (e.key.toLowerCase() === "d" && moves) { draw(); return true; } const l = [...mine.children], i = l.indexOf(document.activeElement); if (i >= 0 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { l[(i + (e.key === "ArrowLeft" ? l.length - 1 : 1)) % l.length].focus({ preventScroll: true }); return true; } return false; } };
}
export const FACES = { chess: (o) => gridFace(o, true), checkers: (o) => gridFace(o, false), four: fourFace, eights: cardFace };
