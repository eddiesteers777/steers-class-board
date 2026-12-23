/* ==========================================
   Anchor Board — Depth Finder's work space (Dec 22 2026; Eddie: "space to work these problems out ... so that they're still
   immersed into the game", then "Both: small, then Bigger"). Over the site's own student whiteboard (js/studentPad.js), so
   the pens, the paper and the math tools are the ones they know.

   small: a yellow dive slate hung by two ropes from their sub, beside the prompt (under it on a phone).
   big: the whiteboard, with the prompt in a card beside it (above it on a phone), the answer along the bottom, and the sub
   still there in a round window. Hide folds the prompt away for more paper. Tapping the window goes back to the water.
   One pad for the whole dive: what they wrote stays when the size changes, on a second try and while they go deeper, and
   it is wiped for the next prompt. Nothing on it is saved or sent.

   makeSlate(o) -> { load(), ask(parts), size(), open(size), close(), wipe(), off(), ropes(), fit(), esc() }
   o: { root, touch, wide(), tight() -> no room for the prompt beside a small one, sub() -> the sub's place on the screen or null, moved(size) after every change, btn(cls, text, fn) }
   parts: { s: the scene, home: [[parent, [its parts in order]], ...], card: [...], line, cho, sym, pad, go, input, ft }
   The prompt's own parts are moved, not copied, so what they typed, a chosen answer and every button stay as they are.
========================================== */
import { el } from "./hubClimb.js?v=14";

const NS = "http://www.w3.org/2000/svg", ICON = {
    pen: '<path d="M4 20l1-4.2L16.6 4.2a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z"/><path d="m14.5 6.5 3 3"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', big: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
    small: '<path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7"/>', keys: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M12 10h.01M17 10h.01M8 14h8"/>', up: '<path d="m6 14 6-6 6 6"/>' };
const svg = (k) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };

/* The whiteboard and its styles, once, and only when a dive starts. */
let loading = null, board = null;   // board: one pad for as long as the page is open, wiped for each dive, because a pad listens for held keys on the whole page and never stops
const sheet = (path) => new Promise((done) => { const href = new URL(path, import.meta.url).href; if (document.querySelector('link[href="' + href + '"]')) { done(); return; } const l = el("link"); l.rel = "stylesheet"; l.onload = l.onerror = () => done(); l.href = href; document.head.append(l); });
const load = () => (loading = loading || Promise.all([import("./studentPad.js?v=10"), sheet("../css/wb.css?v=13"), sheet("../css/padbar.css?v=5")]).then(([m]) => m).catch((e) => { loading = null; throw e; }));

export function makeSlate(o) {
    const root = o.root; let A = null, at = "", box = null, pad = null, rope = null, ticket = 0;
    const btn = (cls, k, t, f, label) => { const b = o.btn(cls, null, f); if (k) b.append(svg(k)); if (t) b.append(el("span", null, t)); if (label) b.setAttribute("aria-label", label); return b; };
    /** Every part back where the prompt had it. */
    function home() { A.home.forEach(([to, l]) => to.append(...l)); if (box) box.remove(); box = rope = null; A.s.classList.remove("keys"); if (A.pad) A.pad.inert = false; }
    function show(size) {
        if (!A) return; const was = at; A.s.classList.add("set"); home(); at = size; if (size) root.dataset.slate = size; else delete root.dataset.slate;
        A.open.classList.toggle("has", !!pad && pad.has()); if (!size) { o.moved(was); return; }
        box = el("div", "sl sl-" + size); box.setAttribute("role", "group"); box.setAttribute("aria-label", "Work space"); const paper = el("div", "wbpaper ppaper sl-paper"), shut = () => close();
        if (size === "small") {
            const bar = el("div", "sl-bar"); bar.append(el("i", "sl-riv"), el("b", null, "Slate"), btn("sl-b sl-more", "big", "Bigger", () => show("big")), A.pad ? btn("sl-b sl-x", "keys", "Keys", shut, "Back to the keys") : btn("sl-b sl-x x", "x", "", shut, "Close the slate")); box.append(bar, paper);
            rope = document.createElementNS(NS, "svg"); rope.setAttribute("class", "sl-rope"); rope.setAttribute("aria-hidden", "true"); rope.innerHTML = "<path/><path/>"; if (A.pad) A.pad.inert = true; A.s.append(rope, box);
        } else {
            const card = el("div", "sl-card"), top = el("div", "sl-top"), fold = btn("sl-hide", "up", "Hide", () => { const f = card.classList.toggle("fold"); fold.lastChild.textContent = f ? "Show" : "Hide"; fold.setAttribute("aria-expanded", String(!f)); under(); o.moved(at); });
            fold.setAttribute("aria-expanded", "true"); top.append(A.card[0], fold); card.append(top, ...A.card.slice(1)); const dock = el("div", "sl-dock"); if (A.sym) dock.append(A.sym); if (A.cho && o.wide() && !A.cho.classList.contains("long")) dock.append(A.cho); A.line.append(A.go); dock.append(A.line);   // four short answers fit along the bottom, so a graph and the answers are both in sight
            const port = btn("sl-port", null, "", shut, "Close the whiteboard and go back to the water"); port.append(el("span", null, A.ft)); const less = btn("sl-b sl-less", "small", "Smaller", () => show("small")); box.append(paper, card, port, dock); if (o.wide()) dock.prepend(less); else box.append(less); less.hidden = o.tight(); A.s.append(box); if (A.pad) A.s.append(A.pad);
        }
        under(); pad.mount(paper); o.moved(was);
    }
    /** The paper starts beside the question (under it on a phone) and gets that room too when the question is hidden, so nothing they wrote is ever behind it. */
    function under() { const c = box && box.querySelector(".sl-card"); if (!c) return; const all = c.classList.contains("fold"); box.classList.toggle("all", all); box.classList.remove("full"); if (!all && o.wide() && c.scrollHeight > c.clientHeight + 2) box.classList.add("full"); box.style.setProperty("--ct", c.offsetHeight + "px"); }
    async function open(size) {
        const t = ++ticket; let m = null; if (!pad) { A.open.disabled = true; try { m = await load(); } catch (e) { m = null; } if (A) A.open.disabled = false; if (t !== ticket || !A) return; if (!m) { A.open.lastChild.textContent = "Try again"; return; } if (!pad) { pad = board = board || m.createStudentPad({ grow: true, zoom: false }); pad.clear(); } }
        show(size || (o.tight() ? "big" : "small"));
    }
    function close() { ticket++; if (at) show(""); }
    return {
        load: () => load().catch(() => {}), size: () => at, open, close, has: () => !!pad && pad.has(),
        /** A prompt is up: its button, and where its parts go. */
        ask(parts) {
            A = parts; at = ""; delete root.dataset.slate; box = rope = null; A.open = btn("sl-open", "pen", "Work it out", () => open()); A.open.classList.toggle("has", !!pad && pad.has()); A.open.dataset.i = 4; A.open.style.setProperty("--i", 4); (o.wide() && !A.pad ? A.s : A.foot).append(A.open);
            if (A.input) A.input.addEventListener("pointerdown", () => { if (at === "small" && A.pad) close(); else if (at === "big" && A.pad) A.s.classList.toggle("keys"); });   // a finger types with our keys, not the tablet's
        },
        /** The next prompt gets a clean slate. The paper they picked stays. */
        wipe() { if (pad) pad.clear(); },
        off() { ticket++; if (A && at) { delete root.dataset.slate; } A = null; at = ""; box = rope = null; },
        /** Two ropes from the sub to the slate, drawn again with every picture of the sea. */
        ropes() {
            if (!rope || at !== "small" || !o.wide()) return; const q = o.sub(); if (!q) return; const W = root.clientWidth, H = root.clientHeight, b = box, l = b.offsetLeft, w = b.offsetWidth, by = b.offsetTop + 4, x = q.x * W, y = Math.min(by - 6, q.bot * H - 6), d = q.wide * W * 0.2;
            [[-1, l + w * 0.3], [1, l + w * 0.7]].forEach(([k, bx], i) => { const x0 = x + k * d; rope.children[i].setAttribute("d", "M" + x0.toFixed(1) + " " + y.toFixed(1) + "Q" + (x0 + (bx - x0) * 0.35).toFixed(1) + " " + (y + (by - y) * 0.75).toFixed(1) + " " + bx.toFixed(1) + " " + by); });
        },
        /** Esc: the open slate goes first. true when it did something. */
        esc() { if (!at) return false; close(); return true; },
    };
}
