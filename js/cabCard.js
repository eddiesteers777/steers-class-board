/* ==========================================
   Anchor Board — the Arcade page's machines (Dec 22 2026, Eddie: "make all the cards in the arcade arcade esk").
   Every game on the Arcade page is a small arcade machine: a lit sign, a screen, the how-to card, a deck with a stick and
   buttons, and a front with the coin slots and their best. This file builds one as plain page parts, so it reads, tabs and
   plays with nothing else loaded. js/cabScreens.js then paints the signs and runs the screens, with the 3D hall's own art.

   cabCard(o) -> the machine. o: { id (hall name: paint, climb, depth, signal, slip, golf, bridge, blitz, drop, merge, grid, mast, glass, stead, cove, hoop, field, pace, key, serve, stripe, fast, keeper, bounce, coach, hoops, bank, kick, snap), cls,
     t (name), tag, d, note (one line to stand out, or ""), best, play, say (the button for a screen reader), art (an svg to
     show until the screen runs), hot, ribbon, off (closed right now: these words on its button, and it can't be pressed), open(), early() }
   dressCabs(lobby) -> once the lobby is on the page. Looks: css/cabs.css.
========================================== */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pic = (box, h) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true"); s.innerHTML = h; return s; };
const STAR = '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>';

/** Each machine's color, and the marks on its small buttons. The seven in the 3D hall keep the colors they have there (js/hallStops.js). */
export const CABS = {
    climb: ["#DCE9FF", "A", "B", "C"], depth: ["#4C94FF", "x", "=", "−"], signal: ["#3FD6E8", "+", "−"], slip: ["#FF86B4", "✓", "✗"], blitz: ["#F2B33D", "×", "÷", "√"],
    paint: ["#FF8A2A", "●", "▲", "◆"], golf: ["#46D08A", "−", "/"], bridge: ["#7FC4FF", "+", "−", "×"], drop: ["#FF6B5E", "◀", "▶", "▼"], merge: ["#A98BFF", "▲", "▼", "▶"], grid: ["#3FD6C8", "?", "⚑"], mast: ["#FF9F4A", "◀", "▶", "▲"], glass: ["#54C8FF", "●", "▲", "◆"], stead: ["#9BE26B", "■", "+", "▲"], cove: ["#FF7A62", "−", "÷", "+"], hoop: ["#FF9F4A", "√", "a", "b"], field: ["#46D08A", "x", "y", "↻"], pace: ["#E2705C", "m", "b", "▶"], key: ["#F2B33D", "π", "r", "×"], serve: ["#FFD98A", "x", "f", "▲"], stripe: ["#7FD8FF", "°", "=", "▶"], fast: ["#FFB45E", "x", "y", "="], keeper: ["#8FE3B0", "%", "/", "?"], bounce: ["#E9A06B", "k", "×", "▼"], coach: ["#8FC4FF", "÷", "×", "▶"], hoops: ["#FF7A4A", "◀", "●", "▲"], bank: ["#6FE0A0", "°", "=", "▶"], kick: ["#5FD38A", "▶", "●", "◆"], snap: ["#6FA8F0", "1", "2", "3"],
};

/** The stick and the small buttons: a picture, drawn from a little above. */
function deck(id) {
    const [c, ...marks] = CABS[id], X = (i) => 62 + i * 27, Y = (i) => 34 - (marks.length > 2 ? Math.sin((i / 2) * Math.PI) * 6 : i * 5);
    const cap = (x, y, r, fill, m) => '<ellipse cx="' + x + '" cy="' + (y + 5) + '" rx="' + (r + 2) + '" ry="' + (r * 0.74 + 2) + '" fill="#02050F"/><path d="M' + (x - r) + " " + y + "v3.5a" + r + " " + r * 0.7 + " 0 0 0 " + 2 * r + ' 0V' + y + 'z" fill="' + fill + '"/><path d="M' + (x - r) + " " + y + "v3.5a" + r + " " + r * 0.7 + " 0 0 0 " + 2 * r + " 0V" + y + 'z" fill="#02050F" opacity=".45"/><ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + r * 0.7 + '" fill="' + fill + '"/><ellipse cx="' + x + '" cy="' + (y - r * 0.24) + '" rx="' + r * 0.66 + '" ry="' + r * 0.3 + '" fill="#fff" opacity=".28"/><text x="' + x + '" y="' + (y + 3.8) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#050B1F">' + m + "</text>";
    return pic("0 0 146 58", '<ellipse cx="25" cy="42" rx="17" ry="10" fill="#02050F"/><ellipse cx="25" cy="40" rx="14" ry="8" fill="#1B2440"/><ellipse cx="25" cy="39" rx="7" ry="4" fill="#02050F"/><path d="M25 39V19" stroke="#DCE4F2" stroke-width="5" stroke-linecap="round"/><path d="M26.6 38V20" stroke="#7E8BA6" stroke-width="1.6"/><circle cx="25" cy="15" r="10.5" fill="' + c + '"/><circle cx="25" cy="15" r="10.5" fill="#02050F" opacity=".16"/><circle cx="24" cy="13.6" r="9" fill="' + c + '"/><ellipse cx="21.4" cy="10.4" rx="3.6" ry="2.6" fill="#fff" opacity=".75"/>' +
        marks.map((m, i) => cap(X(i), Y(i), 10.5, i === 1 && marks.length > 2 ? c : "#F4F0E4", m)).join(""));
}

export function cabCard(o) {
    const a = el("article", "ar-cab cb " + (o.cls || "") + (o.hot ? " hot" : "")), m = el("div", "cb-m"), sign = el("h3", "cb-sign"), tube = el("div", "cb-tube"), glass = el("div", "cb-glass ar-art"), how = el("div", "cb-how ar-cabt"), dk = el("div", "cb-deck"), front = el("div", "cb-front"), best = el("span", "ar-best"), slots = el("span", "cb-slots");
    a.dataset.cab = o.id; a.style.setProperty("--c", CABS[o.id][0]); sign.append(el("span", "cb-name", o.t)); glass.setAttribute("aria-hidden", "true"); if (o.art) glass.innerHTML = o.art; else if (o.id === "bank") { const i = el("img"); i.src = "art/games/bank.webp?v=1"; i.alt = ""; i.loading = "lazy"; glass.append(i); } tube.append(glass);   // Dec 26: the fair's game has no screen of its own to run, so it shows its picture
    how.append(el("span", "ar-tag", o.tag), el("p", null, o.d)); if (o.note) how.append(el("p", "cb-note", o.note));
    const play = el("button", "ar-play cb-play"); play.type = "button"; play.append(el("span", null, o.off || o.play || "Play")); if (o.off) { play.disabled = true; a.classList.add("shut"); } play.setAttribute("aria-label", o.off ? o.t + ": " + o.off : o.say || "Play " + o.t); play.onclick = o.open; if (o.early) { play.onpointerenter = o.early; play.onfocus = o.early; }
    tube.onclick = () => play.click();   // the screen itself plays too, for a finger or a mouse; the button is the one that tabs
    const st = pic("0 0 24 24", STAR); best.append(st, el("span", null, o.best || "New")); slots.append(el("i"), el("i")); slots.setAttribute("aria-hidden", "true"); dk.append(deck(o.id), play); front.append(slots, best); m.append(sign, tube, how, dk, front); if (o.ribbon) a.append(el("span", "ar-ribbon", o.ribbon)); a.append(m); return a;
}

let scr = null, tried = 0;
/** Paint the signs and start the screens. If the pictures don't load, the machines keep their plain signs and drawings. */
export function dressCabs(lobby) {
    if (scr) { scr.dress(lobby); return; } if (Date.now() - tried < 20e3) return; tried = Date.now();
    import("./cabScreens.js?v=27").then((m) => { scr = m; const l = lobby.isConnected ? lobby : document.querySelector(".ar-lobby"); if (l) m.dress(l); }).catch(() => {});
}
