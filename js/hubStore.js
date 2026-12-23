/* ==========================================
   Anchor Board — Student hub, tokens and the Store (Dec 17; Eddie, phase 3: "tokens + looks-only store", "personal best
   matters more than rank", "the reward should be something kids pick themselves").

   Tokens come from the hub server (functions-hub/core.js tkClaim, tkPb, tkGive); this page only shows them. The Store
   sells looks only (js/storeCore.js): a title under their name, an aura behind their character, a pet beside it, and
   (Dec 17) Store-only extras above their head or in their hand, which also need a level (locks cracked) before Buy opens.
   Buying takes two taps (Buy, then Yes), and is one save on the server (op buy). Wearing or taking off is one save (op wear).
   The panel has its own little stage, so a student sees the look on their character before they spend anything.
========================================== */
import * as SC from "./storeCore.js?v=2";
import * as Buddy from "./buddy.js?v=2";
import * as Cel from "./hubCelebrate.js?v=4";
import * as C3 from "./char3d.js?v=4";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn, title) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; if (title) { b.title = title; b.setAttribute("aria-label", title); } return b; };
const ICON = {
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    up: '<path d="M4 17l6-6 4 4 7-7"/><path d="M15 8h6v6"/>',
    boss: '<path d="M4 9l3 3 5-7 5 7 3-3-2 10H6z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1.5S9 8 12 8zm0 0c2-4 6-4 6-1.5S15 8 12 8z"/>',
    hand: '<path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V10m0-.5V4a1.5 1.5 0 0 1 3 0v6m0-4.5a1.5 1.5 0 0 1 3 0V11m0-3a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L4 15a1.6 1.6 0 0 1 2.6-1.9L8 15"/>',
};
const icon = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };
const tok = (n, cls) => { const t = el("span", "st-price" + (cls ? " " + cls : "")); t.innerHTML = SC.tokenSvg(16); t.append(el("b", null, String(n))); return t; };

/** Put an aura, a pet and any extras on a character box (the hero's .me-hero, or the Store's own stage). on: { au, pe, hd, hn }.
 *  Extras go inside the character's own stage (.me-stage / .st-char), so they sit on the head and at the hand at any size. */
export function dress(box, on) {
    if (!box) return;
    const au = SC.auraClass(on && on.au), pe = on && SC.item(on.pe) ? on.pe : "";
    let a = box.querySelector(":scope > .st-aura"), p = box.querySelector(":scope > .st-pet");
    if (au) { if (!a) { a = el("div", "st-aura"); a.append(el("i"), el("i"), el("i")); box.prepend(a); } a.className = "st-aura " + au; } else if (a) a.remove();
    if (pe && !(box._c3 && box._c3.is3d())) { if (!p || p.dataset.id !== pe) { if (p) p.remove(); p = el("div", "st-pet"); p.dataset.id = pe; p.innerHTML = SC.petSvg(pe); box.append(p); } } else if (p) p.remove();
    if (box._c3) {   // a real 3D character wears its pet and extras itself (js/buddy3d.js)
        box._c3.wear(on); const again = () => dress(box, on); box._c3.onUp = again; box._c3.onDown = again;
        if (box._c3.is3d()) { box.querySelectorAll(":scope > .st-pet, .st-hd, .st-hn").forEach((x) => x.remove()); return; }
    }
    const stage = box.querySelector(":scope > .me-stage, :scope > .st-char");
    if (!stage) return;
    ["hd", "hn"].forEach((k) => {
        const id = on && SC.item(on[k]) && SC.item(on[k])[1] === k ? on[k] : "";
        let x = stage.querySelector(":scope > .st-" + k);
        if (id) { if (!x || x.dataset.id !== id) { if (x) x.remove(); x = el("div", "st-" + k + " " + id); x.dataset.id = id; x.innerHTML = SC.extraSvg(id); stage.append(x); } } else if (x) x.remove();
    });
}
export const titleOf = SC.titleOf;
/** The title under their name, or null. */
export function titleTag(on) { const t = SC.titleOf(on); if (!t) return null; const e = el("p", "st-title"); e.append(icon("star"), el("span", null, t)); return e; }
/** The token button in the hero: how many they have; it opens the Store. */
export function tokenBtn(n, fn) {
    const b = btn("hb-tok", null, fn, "Store: " + n + (n === 1 ? " token" : " tokens"));
    const c = el("span", "hb-tokc"); c.innerHTML = SC.tokenSvg(20); b.append(c, el("b", null, String(n)), el("span", null, "Store"));
    return b;
}

/** A short card when tokens come in (on opening the hub, after an Arcade save). got: [[n, kind, label]]. */
export function toast(got, onOpen) {
    if (!got || !got.length) return;
    const old = document.querySelector(".st-toast"); if (old) old.remove();
    const total = got.reduce((s, g) => s + (+g[0] || 0), 0);
    const w = el("div", "st-toast"); w.setAttribute("role", "status");
    const coin = el("span", "st-toastc"); coin.innerHTML = SC.tokenSvg(34);
    const t = el("div", "st-toastt"); t.append(el("b", null, "+" + total + (total === 1 ? " token" : " tokens")));
    got.slice(0, 3).forEach((g) => t.append(el("span", null, SC.earnWords([0, g[0], g[1], g[2]]).what)));
    const go = btn("st-toastgo", "Store", () => { done(); onOpen && onOpen(); });
    const x = btn("st-toastx", null, () => done(), "Close"); x.append(icon("close"));
    w.append(coin, t, ...(onOpen ? [go] : []), x); document.body.append(w);   // no onOpen: the Store is closed now
    requestAnimationFrame(() => w.classList.add("in"));
    Cel.play("in");
    let gone = false; const done = () => { if (gone) return; gone = true; w.classList.remove("in"); setTimeout(() => w.remove(), 300); };
    setTimeout(done, 7000);
}

const EARN = [
    ["gift", "Your first visit", SC.TOKENS.welcome + " to get you started"],
    ["boss", "Your class beats the class boss", SC.TOKENS.boss + " each, the same for everyone"],
    ["up", "Beat your own best in the Arcade", SC.TOKENS.pb + " each, up to " + SC.TOKENS.pbDay + " a day"],
    ["star", "B or above on a quiz or test", String(SC.TOKENS.good)],
    ["up", "Beat your last quiz or test score", SC.TOKENS.up + ", even if it's still not a B"],
    ["hand", "Your teacher can give tokens too", "For effort, helping others and more"],
];

/**
 * The Store panel. ctx: { nm, lk, tk() -> { n, own, on, h }, buy(id) -> Promise<tk | { bad, tk }>, wear(kind, id|null) -> same,
 * room({ on, title, note }) (shows the big character beside the Store; false when this device stays with the drawing), changed(tk) (the page redraws its hero), onClose(), tab ("ti" | "au" | "pe" | "ex" | "earn"), lv() -> their level (locks cracked) }.
 */
export function openStore(ctx) {
    const st = { tab: SC.TABS.some((t) => t[0] === ctx.tab) || ctx.tab === "earn" ? ctx.tab : "ti", try: null, sure: "", busy: "", msg: "" };
    const wrap = el("div", "hs-wrap st-wrap"), panel = el("aside", "hs-panel st-panel"); panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Store");
    wrap.append(panel); document.body.append(wrap); document.body.classList.add("hs-open");
    requestAnimationFrame(() => wrap.classList.add("in"));
    let closed = false;
    function close() {
        if (closed) return; closed = true;
        wrap.classList.add("out"); wrap.classList.remove("in"); document.body.classList.remove("hs-open");
        document.removeEventListener("keydown", esc); setTimeout(() => wrap.remove(), 220);
        ctx.onClose && ctx.onClose();
    }
    const esc = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", esc);

    // the stage: their character with what they wear, or what they are trying on
    const stage = el("div", "st-stage"), fig = el("div", "st-fig");
    const look = ctx.lk && Buddy.validLook(ctx.lk) ? ctx.lk : Buddy.seedLook(ctx.nm || "");
    const ch = el("div", "st-char"); ch.innerHTML = Buddy.svg(look, { size: 150 }); fig.append(ch);   // stays a drawing: with 3D the dressing room (ctx.room) takes this stage's place
    const cap = el("div", "st-cap");
    stage.append(fig, cap);
    setTimeout(() => { if (ch.isConnected) Buddy.animate(ch, { move: "wave", delay: 0.2 }); }, 0);
    const shownOn = () => { const on = Object.assign({}, ctx.tk().on || {}); if (st.try) on[st.try[1]] = st.try[0]; return on; };
    function drawStage() {
        const on = shownOn();
        stage.hidden = !!(ctx.room && ctx.room({ on, title: titleTag(on), note: st.try ? (ctx.tk().own.includes(st.try[0]) ? "Yours" : "Trying on: " + st.try[3]) : "" })); if (stage.hidden) return;
        dress(fig, on);
        cap.replaceChildren(el("b", null, ctx.nm || ""));
        const t = titleTag(on); if (t) cap.append(t);
        if (st.try) { const it = st.try; cap.append(el("small", "st-trying", ctx.tk().own.includes(it[0]) ? "Yours" : "Trying on: " + it[3])); }
    }

    async function act(fn, id) {
        if (st.busy) return; st.busy = id; st.msg = ""; draw();
        try {
            const r = await fn(); if (closed) { if (r && r.tk) ctx.changed(r.tk); return; }   // the panel shut while it saved: what they bought is theirs, so the page still hears about it
            if (r && r.bad) st.msg = r.bad === "short" ? "Not enough tokens yet." : r.bad === "owned" ? "You already have that one." : r.bad === "level" ? "Reach Level " + SC.levelOf(id) + " first." : "That couldn't be saved. Try again.";
            if (r && r.tk) ctx.changed(r.tk);
            if (r && r.ok && st.sure) { Cel.play("win"); const c = fig.querySelector(".st-char"); if (c) Buddy.animate(c, { move: "cheer" }); C3.roomPlay("cheer"); }
        } catch (e) { if (closed) return; st.msg = (e && e.message) || "That couldn't be saved. Try again."; }
        st.busy = ""; st.sure = ""; draw();
    }

    function card(it) {
        const tk = ctx.tk(), own = tk.own.includes(it[0]), on = (tk.on || {})[it[1]] === it[0], trying = st.try && st.try[0] === it[0];
        const c = el("div", "st-item k-" + it[1] + (on ? " on" : "") + (own ? " own" : "") + (trying ? " try" : ""));
        const look = btn("st-look", null, () => { st.try = trying ? null : it; st.sure = ""; draw(); }, (trying ? "Stop trying on " : "Try on ") + it[3]);
        const pv = el("span", "st-pv");
        if (it[1] === "ti") { const p = el("span", "st-pvti"); p.append(icon("star"), el("span", null, it[3])); pv.append(p); }
        else if (it[1] === "au") { const a = el("span", "st-pvau"); dress(a, { au: it[0] }); a.append(el("span", "st-pvdot")); pv.append(a); }
        else C3.picture(pv, it[0], 78, 70, { id: it[0] }, () => (it[1] === "pe" ? SC.petSvg(it[0], 58) : SC.extraSvg(it[0], 58)));
        look.append(pv, el("b", "st-nm", it[3]), el("small", "st-ab", it[4]));
        const need = it[5] || 0, myLv = ctx.lv ? +ctx.lv() || 0 : 0, lowLv = !own && need > myLv;
        if (need) { const lt = el("span", "st-lvtag" + (lowLv ? "" : " ok")); lt.append(icon(lowLv ? "lock" : "check"), el("span", null, "Level " + need)); look.append(lt); }
        c.append(look);
        const foot = el("div", "st-foot");
        if (own) {
            if (on) { const w = el("span", "st-wearing"); w.append(icon("check"), el("span", null, "Wearing")); foot.append(w, btn("st-btn ghost", st.busy === it[0] ? "…" : "Take off", () => act(() => ctx.wear(it[1], null), it[0]))); }
            else foot.append(el("span", "st-ownd", "Yours"), btn("st-btn go", st.busy === it[0] ? "…" : "Wear", () => act(() => ctx.wear(it[1], it[0]), it[0])));
        } else if (st.sure === it[0]) {
            foot.append(btn("st-btn ghost", "Not now", () => { st.sure = ""; draw(); }), btn("st-btn go", st.busy === it[0] ? "Buying…" : "Yes, buy it", () => act(() => ctx.buy(it[0]), it[0])));
        } else {
            foot.append(tok(it[2]));
            if (lowLv) { const b = btn("st-btn short", "Reach Level " + need); b.disabled = true; b.prepend(icon("lock")); foot.append(b); c.append(foot); return c; }
            const short = tk.n < it[2];
            const b = btn("st-btn" + (short ? " short" : " go"), short ? "Need " + (it[2] - tk.n) + " more" : "Buy", () => { st.sure = it[0]; st.try = it; draw(); });
            b.disabled = short || !!st.busy; if (short) b.prepend(icon("lock"));
            foot.append(b);
        }
        c.append(foot);
        return c;
    }

    function earnTab(body) {
        body.append(el("h3", "hs-h", "How to earn tokens"));
        const ul = el("ul", "st-earn");
        EARN.forEach(([ic, a, b]) => { const li = el("li"), i = el("span", "st-earnic"); i.append(icon(ic)); const t = el("span"); t.append(el("b", null, a), el("small", null, b)); li.append(i, t); ul.append(li); });
        body.append(ul);
        const h = ctx.tk().h || [];
        body.append(el("h3", "hs-h", "Lately"));
        if (!h.length) { body.append(el("p", "hs-hint", "Nothing yet. Your tokens show up here as they come in.")); return; }
        const ol = el("ul", "st-hist");
        h.forEach((x) => { const w = SC.earnWords(x), li = el("li"); const t = el("span"); t.append(el("b", null, w.what)); if (w.from) t.append(el("small", null, w.from)); li.append(t, tok("+" + w.n, "plus")); ol.append(li); });
        body.append(ol);
    }

    function draw() {
        const sc = panel.querySelector(".hs-body"), keep = sc ? sc.scrollTop : 0, keepTab = panel.dataset.tab, f = document.activeElement, held = !keepTab || (panel.contains(f) && f.classList.contains("hs-tab"));   // opening it, or picking a tab: the keyboard stands on the tab that is open
        panel.replaceChildren(); panel.dataset.tab = st.tab;
        const tk = ctx.tk();
        const top = el("div", "hs-top st-top");
        const bal = el("div", "st-bal"); bal.innerHTML = SC.tokenSvg(30); bal.append(el("b", null, String(tk.n)), el("span", null, tk.n === 1 ? "token" : "tokens"));
        const x = btn("hs-x", null, close, "Close the Store"); x.append(icon("close"));
        top.append(el("h2", null, "Store"), bal, x);
        const tabs = el("div", "hs-tabs st-tabs"); tabs.setAttribute("role", "tablist");
        SC.TABS.concat([["earn", "Earn"]]).forEach(([k, label]) => { const b = btn("hs-tab", label, () => { st.tab = k; st.sure = ""; draw(); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(st.tab === k)); tabs.append(b); });
        const body = el("div", "hs-body st-body");
        if (st.tab === "earn") earnTab(body);
        else {
            const tab = SC.TABS.find((k) => k[0] === st.tab);
            body.append(el("p", "hs-hint", tab[2] + ". Tap one to try it on" + (st.tab === "ex" ? ", even before you reach the level." : ". Looks only, so pick what you like.")));
            if (st.tab === "ex") body.append(el("p", "hs-hint st-lvnow", "You're Level " + (ctx.lv ? +ctx.lv() || 0 : 0) + ". Crack a topic's lock to go up a level."));
            const grid = el("div", "st-grid"); SC.ITEMS.filter((it) => tab[3].includes(it[1])).forEach((it) => grid.append(card(it))); body.append(grid);
        }
        panel.append(top, stage, tabs, body);
        if (st.msg) { const m = el("p", "hs-msg st-msg", st.msg); m.setAttribute("role", "alert"); panel.append(m); }
        drawStage();
        if (keepTab === st.tab) body.scrollTop = keep;
        if (held) { const t = tabs.querySelector("[aria-selected=true]"); if (t) t.focus({ preventScroll: true }); }
    }
    draw();
    return { close, redraw: () => { if (!closed) draw(); } };
}
