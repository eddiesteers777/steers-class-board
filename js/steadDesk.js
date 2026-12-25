/* ==========================================
   Anchor Board — Cloudstead on the Remote: the islands students have sent, waiting for the teacher. Dec 23 2026.
   Nothing a student builds reaches the board or another student until the teacher puts it up here. What goes up is a copy: if
   the student builds on and sends it again, the board keeps the checked one until the teacher puts the new one up. An island
   can be taken down at once, set aside (it never shows, and the student keeps their points), or all of them hidden with one tap.

   G.ws (kept with the game): [{ no, id, st, v }] st: "new" a build waiting, "up" the newest is on the board, "no" set aside.
   v: which copy is on the board (0: none). The builds: the newest from each student is in their own entry in the room; the
   copies on the board are at rooms/{code}/s/_i{no}, which only the teacher's screens can read. Closing the room deletes them.
========================================== */
import * as B from "./steadBlocks.js?v=2";

export function makeDesk({ el, btn, name, changed, redraw }) {
    const now = new Map(), copy = new Map(), pics = new Map(), turns = new Map(); let unsaved = new Set(), sent = [], open = 0, P = null;
    const list = (G) => (G && G.ws) || [], short = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
    /** A picture of a build from one side, made once and moved into each redraw of the panel. */
    function pic(text, turn) {
        const k = short(text) + "|" + turn; if (!pics.has(k)) { if (pics.size > 90) pics.clear(); const c = el("canvas", "sdpic"); c.width = 480; c.height = 320; pics.set(k, c); (P || (P = import("./steadPics.js?v=3"))).then((x) => x.picture(text, 480, 320, turn)).then((q) => { if (q) c.getContext("2d").drawImage(q, 0, 0); c.classList.add("in"); }, () => { P = null; pics.delete(k); }); }
        return pics.get(k);
    }
    /** Copies are numbered from round × 100 in a game of Rounds, so the board never takes an old round's island for a new one. */
    const put = (G, w, st) => { open = 0; if (st === "up") { copy.set(w.no, now.get(w.id)); w.v = Math.max(+w.v || 0, (+G.rd || 0) * 100) + 1; w.st = "up"; unsaved.add(w.no); } else if (st === "down") { copy.delete(w.no); w.st = "new"; w.off = 1; if (G.gb === w.no) G.gb = 0; } else { w.st = st; if (st === "no") { w.h = short(now.get(w.id) || ""); copy.delete(w.no); w.off = 1; if (G.gb === w.no) G.gb = 0; } } if (st === "up") w.off = 0; };
    return {
        /** A student's newest build came in (or this Remote just took the game over and hears everyone's again). */
        hear(G, id, text) {
            if (now.get(id) === text || !B.read(text)) return; const p = G.players[id]; if (!p) return; now.set(id, text); const l = G.ws || (G.ws = []); let w = l.find((x) => x.id === id);
            if (!w) { l.push({ no: p.no, id, st: "new", v: 0, off: 1 }); redraw(); return; } if (w.st === "no" ? w.h !== short(text) : copy.get(w.no) !== text) w.st = "new"; redraw();
        },
        /** Build Battle (js/steadJudge.js): a student's newest build, the copy on the board, a picture, and putting several up or taking one down. */
        text: (id) => now.get(id) || "", shown: (no) => copy.get(no) || "", pic,
        raise(G, l) { l.forEach((w) => { if (now.has(w.id) && (!w.v || w.off || copy.get(w.no) !== now.get(w.id))) put(G, w, "up"); }); }, lower(G, w) { if (w.v && !w.off) put(G, w, "down"); },
        waiting: (G) => list(G).filter((w) => w.st === "new").length,
        /** Copies to save (each once). again: that save failed, so they go with the next one. */
        out(path) { sent = [...unsaved]; unsaved = new Set(); return sent.filter((n) => copy.has(n)).map((n) => ({ path: path + "_i" + n, data: { a: copy.get(n) } })); },
        again() { sent.forEach((n) => unsaved.add(n)); sent = []; },
        /** This Remote took the game over: fetch the copies that are on the board. */
        async load(get, G) { now.clear(); copy.clear(); unsaved = new Set(); await Promise.all(list(G).filter((w) => w.v && !w.off).map(async (w) => { try { const x = await get("_i" + w.no); if (x && B.read(x.a)) copy.set(w.no, x.a); else w.off = 1; } catch (e) { w.off = 1; } })); },
        clear() { now.clear(); copy.clear(); pics.clear(); turns.clear(); unsaved = new Set(); sent = []; open = 0; },
        drop(G, id) { G.ws = list(G).filter((w) => w.id !== id); now.delete(id); },
        /** What the board is told: numbers, names and copies of the islands that are up, whether they are hidden, and the one to show big. */
        stage(G, who) { return { gi: list(G).filter((w) => w.v && !w.off).map((w) => [w.no, who(w.id), w.v]), gh: G.gh ? 1 : 0, gb: +G.gb || 0 }; },
        panel(p, G) {
            const box = el("div", "sddesk"), all = list(G), wait = all.filter((w) => w.st === "new" && now.has(w.id)), up = all.filter((w) => w.v && !w.off && copy.has(w.no)), no = all.filter((w) => w.st === "no" && now.has(w.id));
            const again = () => { const q = el("div"); this.panel(q, G); box.replaceWith(q.firstChild); };
            const card = (w, kind) => {
                const text = kind === "up" ? copy.get(w.no) : now.get(w.id), key = kind + w.no, turn = turns.get(key) || 0, c = el("div", "sdcard" + (open === key ? " big" : "")), v = btn("sdsee", null, () => { open = open === key ? 0 : key; again(); }); v.append(pic(text, turn)); v.setAttribute("aria-label", name(w.id) + "'s island. Tap to see it " + (open === key ? "smaller" : "bigger"));
                const spin = btn("sdspin", null, () => { turns.set(key, (turn + 1) % 4); again(); }); spin.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.300 6M20 5v6h-6"/></svg>'; spin.title = "See the next side"; spin.setAttribute("aria-label", "See the next side of " + name(w.id) + "'s island"); const see = el("div", "sdseew"); see.append(v, spin); c.append(see, el("b", null, name(w.id) + (kind === "new" && w.v && !w.off ? " (newer)" : "")));
                const row = el("div", "sdbtns"), b = (cls, t, st) => row.append(btn("btn " + cls, t, () => { put(G, w, st); changed(); }));
                if (kind === "new") { b("go", "Put it up", "up"); b("ghost", "Set aside", "no"); }
                else if (kind === "up") { const big = btn("btn " + (G.gb === w.no ? "go" : "ghost"), G.gb === w.no ? "Staying here" : "Show it", () => { G.gb = G.gb === w.no ? 0 : w.no; changed(); }); big.setAttribute("aria-pressed", String(G.gb === w.no)); row.append(big); b("ghost", "Take down", "down"); }
                else b("ghost", "Bring back", "new");
                c.append(row); return c;
            }, sec = (t, n) => { const h = el("p", "vrsec", t); h.append(el("b", null, String(n))); box.append(h); }, grid = (l, k) => { const g = el("div", "sdgrid"); l.forEach((w) => g.append(card(w, k))); box.append(g); };
            sec("Waiting for your OK", wait.length); if (wait.length) { if (wait.length > 1) box.append(btn("btn ghost sdallup", "Put up all " + wait.length, () => { wait.forEach((w) => put(G, w, "up")); changed(); })); grid(wait, "new"); } else box.append(el("p", "gpnote", up.length ? "Nothing waiting. New islands show here first." : "An island shows here when a student sends it, and everyone's comes in when time is up. The class sees one only after you put it up."));
            if (up.length) { sec("On the board", up.length); const h = btn("btn " + (G.gh ? "go" : "ghost") + " sdallup", G.gh ? "Show the islands again" : "Hide every island", () => { G.gh = G.gh ? 0 : 1; changed(); }); h.setAttribute("aria-pressed", String(!!G.gh)); box.append(h); grid(up.slice().reverse(), "up"); }
            if (no.length) { const d = el("details", "sdno"); d.append(el("summary", null, "Set aside (" + no.length + ")")); const g = el("div", "sdgrid"); no.forEach((w) => g.append(card(w, "no"))); d.append(g); box.append(d); }
            p.append(box);
        },
    };
}
