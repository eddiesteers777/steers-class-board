/* ==========================================
   Anchor Board — Harbor Glass on the Remote: the windows students have fired, waiting for the teacher. Dec 23 2026.
   Nothing a student draws reaches the board or another student until the teacher puts it up here. A window can be taken down
   again at once, set aside (it never shows, and the student keeps their points), or all of them hidden with one tap.

   G.ws (kept with the game): [{ i, id, st }] st: "new" waiting, "up" on the board, "no" set aside. The drawings themselves are
   kept apart: in this file while the game runs, and once each at rooms/{code}/s/_w{i}, which only the teacher's screens can read.
   Closing the room deletes them.
========================================== */
import * as A from "./glassArt.js?v=1";
import * as D from "./glassDraw.js?v=1";

const MOST = 240;
export function makeDesk({ el, btn, name, changed }) {
    const arts = new Map(), pics = new Map(); let unsaved = [], sent = [], open = 0;
    const list = (G) => (G && G.ws) || [], of = (G, st) => list(G).filter((w) => w.st === st);
    /** A picture of a window, made once and moved into each redraw of the panel. */
    function pic(i, px) { const k = i + "|" + px; if (!pics.has(k)) { const c = el("canvas", "glpic"); c.width = c.height = px; const a = A.read(arts.get(i) || ""); if (a) D.picture(c.getContext("2d"), a, px, 1); else return c; pics.set(k, c); } return pics.get(k); }
    const put = (G, w, st) => { w.st = st; if (st !== "up" && G.gb === w.i) G.gb = 0; open = 0; };
    return {
        /** A window just fired. */
        add(G, id, text) { if (!A.read(text)) return; const l = G.ws || (G.ws = []); if (l.length >= MOST) return; const i = (G.wi = (+G.wi || 0) + 1); l.push({ i, id, st: "new" }); arts.set(i, text); unsaved.push(i); },
        waiting: (G) => of(G, "new").length,
        /** Drawings to save (each once). again: that save failed, so they go with the next one. */
        out(path) { sent = unsaved; unsaved = []; return sent.map((i) => ({ path: path + "_w" + i, data: { a: arts.get(i) } })); },
        again() { unsaved = sent.concat(unsaved); sent = []; },
        /** This Remote took the game over: fetch the drawings that can still be put up. */
        async load(get, G) { arts.clear(); pics.clear(); unsaved = []; await Promise.all(list(G).filter((w) => w.st !== "no").map(async (w) => { try { const x = await get("_w" + w.i); if (x && typeof x.a === "string") arts.set(w.i, x.a); } catch (e) { /* that one stays off the board */ } })); G.ws = list(G).filter((w) => w.st === "no" || arts.has(w.i)); },
        clear() { arts.clear(); pics.clear(); unsaved = []; sent = []; open = 0; },
        drop(G, id) { G.ws = list(G).filter((w) => w.id !== id); },
        /** What the board is told: numbers and names of the windows that are up, whether they are hidden, and the one to show big. */
        stage(G, who) { return { gw: of(G, "up").map((w) => [w.i, ...who(w.id)]), gh: G.gh ? 1 : 0, gb: +G.gb || 0 }; },
        panel(p, G) {
            const box = el("div", "gldesk"), wait = of(G, "new"), up = of(G, "up"), no = of(G, "no");
            const card = (w, kind) => {
                const c = el("div", "glcard" + (open === w.i ? " big" : "")), v = btn("glsee", null, () => { open = open === w.i ? 0 : w.i; changed0(); }); v.append(pic(w.i, 360)); v.setAttribute("aria-label", name(w.id) + "'s window. Tap to see it " + (open === w.i ? "smaller" : "bigger")); c.append(v, el("b", null, name(w.id)));
                const row = el("div", "glbtns"), b = (cls, t, st) => { const x = btn("btn " + cls, t, () => { put(G, w, st); changed(); }); row.append(x); };
                if (kind === "new") { b("go", "Put it up", "up"); b("ghost", "Set aside", "no"); }
                else if (kind === "up") { const big = btn("btn " + (G.gb === w.i ? "go" : "ghost"), G.gb === w.i ? "Showing big" : "Show big", () => { G.gb = G.gb === w.i ? 0 : w.i; changed(); }); big.setAttribute("aria-pressed", String(G.gb === w.i)); row.append(big); b("ghost", "Take down", "new"); }
                else b("ghost", "Bring back", "new");
                c.append(row); return c;
            }, changed0 = () => { const q = el("div"); this.panel(q, G); box.replaceWith(q.firstChild); };
            const sec = (t, n) => { const h = el("p", "vrsec", t); h.append(el("b", null, String(n))); box.append(h); }, grid = (l, k) => { const g = el("div", "glgrid"); l.forEach((w) => g.append(card(w, k))); box.append(g); };
            sec("Waiting for your OK", wait.length); if (wait.length) { if (wait.length > 1) box.append(btn("btn ghost glall", "Put up all " + wait.length, () => { wait.forEach((w) => put(G, w, "up")); changed(); })); grid(wait, "new"); } else box.append(el("p", "gpnote", up.length ? "Nothing waiting. New windows show here first." : "A window shows here when a student lights one. The class sees it only after you put it up."));
            if (up.length) { sec("On the board", up.length); const h = btn("btn " + (G.gh ? "go" : "ghost") + " glall", G.gh ? "Show the windows again" : "Hide every window", () => { G.gh = G.gh ? 0 : 1; changed(); }); h.setAttribute("aria-pressed", String(!!G.gh)); box.append(h); grid(up.slice().reverse(), "up"); }
            if (no.length) { const d = el("details", "glno"); d.append(el("summary", null, "Set aside (" + no.length + ")")); const g = el("div", "glgrid"); no.forEach((w) => g.append(card(w, "no"))); d.append(g); box.append(d); }
            p.append(box);
        },
    };
}
