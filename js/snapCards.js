/* ==========================================
   Anchor Board — the play cards of Harbor Gridiron (Dec 27 2026): three drawn plays at a time over the foot of the field, quick enough that picking one takes two seconds. The best is first and already chosen, so Enter or
   Space plays it. Offense: Coach's picks, Runs, Options, Passes, Kicks. Defense: Coach's picks and all the calls.
   The drawings are made here from js/snapBook.js art() and CALLS, as plain svg, once each and kept.

   playArt(play, flip) -> svg text      callArt(call) -> svg text      ready(play) -> its card's word for what it is
   makeCards({ pick(id, flip), moved() }) -> { el, show({ side, picks, kicks, flip, title, sub }), hide(), key(code) -> took it?, open, at() }
========================================== */
import { PLAYS, CALLS, playOf, callOf, art } from "./snapBook.js?v=1";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/* the drawing: across is -21 to 21 yards, up is 7 behind the ball to 21 ahead of it. 5 dots a yard. */
const K = 5, WX = 21, UP = 21, DN = 8.5, X = (w) => +((Math.max(-WX + 1, Math.min(WX - 1, w)) + WX) * K).toFixed(1), Y = (u) => +((UP - Math.max(-DN + 1, Math.min(UP - 1, u))) * K).toFixed(1), VB = '0 0 ' + 2 * WX * K + " " + (UP + DN) * K;
const COL = { route: "#FFFFFF", carry: "#FFC94A", fake: "#8FE3FF", block: "#A9BCD8" };
const grass = () => { let s = '<rect width="' + 2 * WX * K + '" height="' + (UP + DN) * K + '" fill="#1E5B3C"/>'; for (let u = 5; u < UP; u += 5) s += '<path d="M0 ' + Y(u) + "H" + 2 * WX * K + '" stroke="#fff" stroke-opacity=".17"/>'; return s + '<path d="M0 ' + Y(0) + "H" + 2 * WX * K + '" stroke="#6FB6FF" stroke-width="2" stroke-opacity=".9"/>'; };
/** A way with its corners rounded a little, and what is at the end of it: an arrow, a bar for a block, a dot for "stop and turn round". */
function wayOf(pts, kind, sit) {
    /* a way that leaves the card's top is cut where it leaves, so its arrow still points the right way */
    const l = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [u0, w0] = l[l.length - 1], [u, w] = pts[i]; if (u > UP - 2.5) { const k = u === u0 ? 1 : Math.max(0, (UP - 2.5 - u0) / (u - u0)); l.push([UP - 2.5, w0 + (w - w0) * k]); break; } l.push([u, w]); } if (l.length < 2) return "";
    const P = l.map(([u, w]) => [X(w), Y(u)]), n = P.length, [ex, ey] = P[n - 1], [px, py] = P[n - 2], a = Math.atan2(ey - py, ex - px), c = COL[kind]; let d = "M" + P[0].join(" "); for (let i = 1; i < n - 1; i++) { const [x, y] = P[i], b = P[i - 1], e = P[i + 1], r = (q) => { const L = Math.hypot(q[0] - x, q[1] - y) || 1, k = Math.min(9, L / 2) / L; return [(x + (q[0] - x) * k).toFixed(1), (y + (q[1] - y) * k).toFixed(1)]; }; d += "L" + r(b).join(" ") + "Q" + x + " " + y + " " + r(e).join(" "); } d += "L" + ex + " " + ey;
    const rot = (t) => (ex + Math.cos(a + t) * 9).toFixed(1) + " " + (ey + Math.sin(a + t) * 9).toFixed(1), bar = (t) => (ex + Math.cos(a + t) * 6).toFixed(1) + " " + (ey + Math.sin(a + t) * 6).toFixed(1), end = kind === "block" ? "M" + bar(Math.PI / 2) + "L" + bar(-Math.PI / 2) : sit ? "" : "M" + rot(2.55) + "L" + ex + " " + ey + "L" + rot(-2.55), line = (w, k, o) => '<path d="' + d + end + '" fill="none" stroke="' + k + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (o || "") + "/>";
    return line(7, "#0B2A20", ' stroke-opacity=".55"') + line(kind === "carry" ? 4.2 : kind === "block" ? 2.4 : 3.2, c, kind === "fake" ? ' stroke-dasharray="7 6"' : "") + (sit ? '<circle cx="' + ex + '" cy="' + ey + '" r="4.5" fill="' + c + '"/>' : "");
}
const kept = new Map(), once = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
export const playArt = (play, flip = false) => once(play.id + (flip ? "<" : ">"), () => {
    let s = grass(); if (play.kind === "special") {
        const far = play.kick !== "punt"; s += far ? '<path d="M' + X(-3.4) + " " + Y(19) + "V" + Y(12) + "H" + X(3.4) + "V" + Y(19) + "M" + X(0) + " " + Y(12) + "V" + Y(9.5) + '" fill="none" stroke="#FFC94A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' : ""; const y0 = Y(-6), y1 = Y(far ? 17 : 18), bend = far ? 4 : 38; s += '<path d="M' + X(0) + " " + y0 + "Q" + (X(0) + bend) + " " + (y0 + y1) / 2 + " " + X(far ? 0 : 5) + " " + y1 + '" fill="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="2 8" stroke-linecap="round"/><ellipse cx="' + X(0) + '" cy="' + y0 + '" rx="5" ry="8" fill="#B5652D" stroke="#fff" stroke-width="1.5"/>'; return svg(s);
    }
    /* the back stands so close to the quarterback that one would hide the other: drawn a little further off */
    const A = art(play, flip), qb = A.men.find((m) => m.pos === "QB").at, rb = A.men.find((m) => m.pos === "RB"), off = rb.at[1] - qb[1]; if (off && Math.abs(off) < 3.6 && Math.abs(rb.at[0] - qb[0]) < 3) { const to = [rb.at[0], qb[1] + Math.sign(off) * 3.6]; rb.at = to; for (const w of A.ways) if (w.pos === "RB") w.pts = [to, ...w.pts.slice(1)]; }
    for (const k of ["block", "fake", "route", "carry"]) for (const w of A.ways) if (w.kind === k) s += wayOf(w.pts, k, w.sit);
    for (const m of A.men) { const x = X(m.at[1]), y = Y(m.at[0]); s += m.n ? '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#F4F7FB" stroke="#0B2A20" stroke-width="1.5"/><text x="' + x + '" y="' + (y + 4.6) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#081B45">' + m.n + "</text>" : '<circle cx="' + x + '" cy="' + y + '" r="' + (m.pos === "QB" || (m.pos === play.by) ? 6 : 4.6) + '" fill="' + (m.pos === "QB" || m.pos === play.by ? "#FFC94A" : "#B9CBE2") + '" stroke="#0B2A20" stroke-width="1.5"/>'; }
    return svg(s);
});
/** A call: the deep players each with a patch to look after, the ones who rush with an arrow, or a line to the player they take. */
export const callArt = (c) => once("call " + c.id, () => {
    let s = grass(); const dot = (w, u, k = "#FF9C8A") => '<circle cx="' + X(w) + '" cy="' + Y(u) + '" r="5.5" fill="' + k + '" stroke="#0B2A20" stroke-width="1.5"/>', arrow = (w, u, w1, u1, k) => wayOf([[u, w], [u1, w1]], k), n = c.deep;
    for (let i = 0; i < n; i++) { const w = n === 1 ? 0 : -14.5 + (29 / (n - 1)) * i, r = n === 1 ? 62 : 27 / (n > 3 ? 1.25 : 1) + (n === 2 ? 16 : 0); s += '<ellipse cx="' + X(w) + '" cy="' + Y(15.5) + '" rx="' + r + '" ry="17" fill="#6FB6FF" fill-opacity=".34" stroke="#9FD0FF" stroke-opacity=".7"/>' + dot(w, 14, "#9FD0FF"); }
    for (const w of [-17, -9, 9, 17]) s += '<circle cx="' + X(w) + '" cy="' + Y(-1.4) + '" r="4" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.8"/>'; for (const w of [-3.3, -1.65, 0, 1.65, 3.3]) s += '<circle cx="' + X(w) + '" cy="' + Y(-1.4) + '" r="3.6" fill="#fff" fill-opacity=".5"/>';
    for (let i = 0; i < c.rush; i++) { const w = -5.6 + (11.2 / (c.rush - 1)) * i; s += arrow(w, i % 2 && c.rush > 4 ? 4 : 1.8, w * 0.5, -5, "carry") + dot(w, i % 2 && c.rush > 4 ? 4 : 1.8); }
    const left = Math.max(0, 11 - n - c.rush), at = [-17, 17, -9, 9, 0, -4.5, 4.5].slice(0, left); for (const w of at) { if (c.man && Math.abs(w) > 5) s += arrow(w, 6, w, 0.6, "fake"); else if (!c.man) s += '<ellipse cx="' + X(w) + '" cy="' + Y(6) + '" rx="16" ry="9" fill="#FFC94A" fill-opacity=".24"/>'; s += dot(w, 6, "#FFD98A"); } return svg(s);
});
const svg = (s) => '<svg viewBox="' + VB + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + s + "</svg>";
export const ready = (p) => ({ run: "Run", option: "Option", pass: "Pass", special: "Kick" }[p.kind] || "Defense");
const TABS = [["coach", "Coach's picks"], ["run", "Runs"], ["option", "Options"], ["pass", "Passes"], ["special", "Kicks"]];

export function makeCards(o) {
    const root = el("section", "sgcards"), head = el("div", "sghead"), ttl = el("b"), sub = el("span"), tabs = el("div", "sgtabs"), row = el("div", "sgrow"), flipB = el("button", "sgflip"), prev = el("button", "sgpg"), next = el("button", "sgpg"), foot = el("div", "sgfoot"); let st = null, tab = "coach", list = [], page = 0, cur = 0, flip = false, open = false, gone = 0;
    root.hidden = true; root.setAttribute("aria-label", "Pick a play"); tabs.setAttribute("role", "tablist"); flipB.type = prev.type = next.type = "button"; flipB.append(el("span", "sgfl", "⇄"), el("span", null, "Flip"), el("kbd", null, "F")); prev.textContent = "‹"; next.textContent = "›"; prev.setAttribute("aria-label", "The three before"); next.setAttribute("aria-label", "Three more"); const words = el("div", "sgword"); words.append(ttl, sub); head.append(words, tabs, flipB); const mid = el("div", "sgmid"); mid.append(prev, row, next); root.append(head, mid, foot);
    flipB.onclick = () => { turn(); }; prev.onclick = () => go(-1); next.onclick = () => go(1);
    const pages = () => Math.max(1, Math.ceil(list.length / 3)), go = (d) => { const n = pages(); if (n < 2) return; page = (page + d + n) % n; cur = 0; draw(); o.moved(); }, turn = () => { if (st.side) return; flip = !flip; draw(); o.moved(); };
    const lists = (k) => (st.side ? (k === "coach" ? st.picks : []) : k === "coach" ? st.picks : k === "special" ? st.kicks : PLAYS.filter((p) => p.kind === k).map((p) => p.id));
    const choose = (id) => { if (!open || performance.now() - gone < 120) return; hide(); o.pick(id, flip); };
    function setTab(k) { tab = k; list = lists(k); page = 0; cur = 0; draw(); }
    function draw() {
        tabs.replaceChildren(...TABS.filter(([k]) => lists(k).length).map(([k, t]) => { const b = el("button", null, t); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(k === tab)); b.onclick = () => { setTab(k); o.moved(); }; return b; })); tabs.hidden = tabs.children.length < 2;
        flipB.hidden = !!st.side; flipB.setAttribute("aria-pressed", String(flip)); const now = list.slice(page * 3, page * 3 + 3); prev.hidden = next.hidden = pages() < 2;
        row.replaceChildren(...now.map((id, i) => {
            const p = st.side ? callOf(id) : playOf(id), b = el("button", "sgcard"), pic = el("span", "sgart"), t = el("span", "sgname", p.t), n = el("kbd", null, String(i + 1)), say = el("span", "sgsay", p.say); b.type = "button"; b.dataset.id = id; pic.innerHTML = st.side ? callArt(p) : playArt(p, flip); if (tab === "coach" && page === 0 && i === 0) pic.append(el("i", "sgbest", "Coach's pick")); b.append(pic, n, t, say); b.setAttribute("aria-label", (i + 1) + ". " + p.t + ". " + p.say); b.classList.toggle("on", i === cur); b.onclick = () => choose(id); b.onpointermove = (e) => { if (e.pointerType === "mouse" && cur !== i && (e.movementX || e.movementY)) { cur = i; mark(); } }; return b;
        }));
        foot.replaceChildren(...(pages() > 1 ? Array.from({ length: pages() }, (_, i) => el("i", i === page ? "on" : "")) : []));
    }
    const mark = () => [...row.children].forEach((b, i) => b.classList.toggle("on", i === cur));
    function show(s) { st = s; flip = !!s.flip; ttl.textContent = s.title; sub.textContent = s.sub || ""; open = true; gone = performance.now(); root.hidden = false; root.classList.toggle("def", !!s.side); setTab("coach"); root.classList.remove("in"); void root.offsetWidth; root.classList.add("in"); }
    function hide() { open = false; root.hidden = true; }
    /** The first quarter of a second is for a finger that is still pressing from the last play. Arrow keys or A and D pick a card, up and down (W and S) change the tab, 1 2 3 play one, Enter or Space plays the chosen one, F flips. */
    function key(code) {
        if (!open) return false; if (performance.now() - gone < 260) return true; const n = row.children.length, d = /^(?:Digit|Numpad)([1-3])$/.exec(code);
        if (d) { if (row.children[d[1] - 1]) choose(row.children[d[1] - 1].dataset.id); return true; } if (code === "Enter" || code === "Space" || code === "NumpadEnter") { if (row.children[cur]) choose(row.children[cur].dataset.id); return true; }
        if (code === "KeyF") { turn(); return true; } const s = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code], t = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code];
        if (s) { cur += s; if (cur < 0) { cur = 0; if (pages() > 1) { go(-1); cur = row.children.length - 1; } } else if (cur >= n) { cur = n - 1; if (pages() > 1) go(1); } mark(); o.moved(); return true; } if (t) { const l = TABS.filter(([k]) => lists(k).length).map((x) => x[0]), i = l.indexOf(tab); if (l.length > 1) { setTab(l[(i + t + l.length) % l.length]); o.moved(); } return true; } return false;
    }
    return { el: root, show, hide, key, get open() { return open; }, at: () => ({ tab, page, cur, flip, ids: list.slice(page * 3, page * 3 + 3) }), tab: (d) => key(d < 0 ? "ArrowUp" : "ArrowDown") };
}
