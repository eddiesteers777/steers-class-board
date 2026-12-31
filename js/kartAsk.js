/* ==========================================
   Anchor Board — the questions behind the item boxes of the kart races (Dec 26 2026, QUEUE 406). The Arcade's own question page (solo.html, js/soloPage.js) in a frame that stays out of sight until a box is opened, so the
   questions, the whiteboard and the record are the same as in every other game and nothing is made twice. It is fetched the first time a race is picked, never for a free drive.
     makeAsk({ get, add, host }) -> ask
       get() -> { state: "ready" | "none" (this class has no questions) | "wait" | "err", data (what solo.html begins with) }     add(round): answers to hand in (js/hubArcade.js kart)     host: the element the frame lives in
       ask.warm()  get it ready    ask.state  "wait", "on" (ready to ask), or "none"    ask.open(item, done)  show one question; done(true | false | null)    ask.hand()  hand in what has been answered (after a race)    ask.busy    ask.end()
========================================== */
export function makeAsk({ get, add, host }) {
    let f = null, state = "", cb = null, dead = false, loaded = false, T = 0, tries = 0; const same = self.origin !== "null", post = (m) => { try { f.contentWindow.postMessage(m, same ? location.origin : "*"); } catch (e) { /* it is gone */ } };
    const done = (v) => { const c = cb; cb = null; if (f) { f.style.visibility = "hidden"; f.inert = true; f.blur(); } if (c) c(v); };
    /** The page is there: begin as soon as what the class is learning is known. */
    function begin() { clearTimeout(T); if (dead || state === "on" || state === "asked") return; const q = get(); if (q.state === "ready") { state = "asked"; post(q.data); } else if (q.state === "none") state = "none"; else { state = "wait"; if (tries++ < 40) T = setTimeout(begin, 1500); } }
    function hear(e) {
        if (dead || !f || e.source !== f.contentWindow || (same && e.origin !== location.origin) || !e.data) return; const d = e.data;
        if (d.t === "ready") { loaded = true; begin(); } else if (d.t === "set") state = "on"; else if (d.t === "none") state = d.why === "net" ? "wait" : "none"; else if (d.t === "round") { if (d.r) add(d.r); } else if (d.t === "asked") done(d.ok === true ? true : d.ok === false ? false : null); else if (d.t === "leave") { state = "wait"; done(null); }
    }
    addEventListener("message", hear);
    return {
        get state() { return state === "asked" || !state ? "wait" : state; }, get busy() { return !!cb; },
        warm() { if (dead) return; if (!f) { f = document.createElement("iframe"); f.title = "Question"; f.className = "kt-ask"; f.src = new URL("../solo.html?v=2", import.meta.url).href; f.style.visibility = "hidden"; f.inert = true; host.append(f); if (get().state === "none") state = "none"; } else if (loaded && state !== "on") { tries = 0; begin(); } },
        open(item, then) { if (dead || state !== "on" || cb) { then(null); return; } cb = then; f.inert = false; f.style.visibility = "visible"; post({ t: "ask", item }); try { f.contentWindow.focus(); } catch (e) { /* ok */ } },
        hand() { if (state === "on") post({ t: "hand" }); }, away() { if (cb) { cb = null; if (f) { f.style.visibility = "hidden"; f.inert = true; } } },
        /** What they have answered and not handed in yet goes now, on the spot. */
        end() { if (dead) return; dead = true; clearTimeout(T); removeEventListener("message", hear); cb = null; if (f) { try { const s = f.contentWindow.__soloEnd, r = typeof s === "function" ? s() : null; if (r && r.n > 0) add(r); } catch (e) { /* it never loaded */ } f.remove(); f = null; } },
    };
}
