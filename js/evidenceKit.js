/* ==========================================
   Anchor Board — STEM Evidence, the pieces its pages share (Dec 21, 2026): small builders, the topic and standard box,
   the student-name warning and the saving queue. Used by evidence.html (js/evidencePage.js) and the observer's page
   (js/observePage.js). No network of its own: each page says how a write is sent.
========================================== */
import * as K from "./captureCore.js?v=3";
import { namesIn } from "./evidenceCore.js?v=4";
import { STANDARDS } from "../data/standards.js?v=68";

export function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
export const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
export const fmtDay = (d, o) => { const t = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString("en-US", o || { month: "short", day: "numeric" }); };
export const kept = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } return null; };
export function copyBtn(label, get) {
    const b = btn("btn ghost", label, async () => {
        const t = get().trim(); let done = false;
        try { await navigator.clipboard.writeText(t); done = true; } catch { const x = el("textarea"); x.value = t; x.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(x); x.select(); try { done = document.execCommand("copy"); } catch { /* old browser */ } x.remove(); b.focus(); }
        b.textContent = done ? "Copied" : "Could not copy"; setTimeout(() => (b.textContent = label), 1600);
    });
    return b;
}
export const chip = (text, on, fn, k) => { const b = btn("evChip", text, fn); b.setAttribute("aria-pressed", String(!!on)); if (k) b.dataset.k = k; return b; };
export const grow = (t) => { if (CSS.supports("field-sizing", "content")) return; t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; };
export const time = (ms) => new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export const badge = (src) => { const b = el("span", "evSrc", K.SRC[src] || K.SRC.me); b.dataset.src = src; return b; };

/** The pieces that need the page: X = { D, CLS, plan(period, day) }. */
export function makeKit(X) {
    const { D } = X, plan = (...a) => X.plan(...a);
    /** Topic and standards for one capture or log. get(): { topic, std }; set(o). The day's plan fills them in; every part can be changed. */
    function about(per, d, get, set) {
        const w = el("div", "evAbout"), l = el("label", "evLab", "Topic"), t = el("input"), id = "tp" + K.newId(), chips = el("div", "evChips"), warn = nameWarn();
        l.htmlFor = id; t.id = id; t.type = "text"; t.value = get().topic; t.placeholder = X.obs ? "What is being taught?" : "What are you teaching?"; t.dataset.k = "topic"; t.oninput = () => { set({ topic: t.value }); warn.check(t.value); }; warn.check(t.value);
        const paint = () => {
            const have = get().std.split(/,\s*/).filter(Boolean), offer = [...new Set(plan(per, d).offer.concat(have))], flip = (c) => { const now = get().std.split(/,\s*/).filter(Boolean); set({ std: (now.includes(c) ? now.filter((x) => x !== c) : now.concat(c)).join(", ") }); paint(); };
            const add = el("select"), all = (STANDARDS[X.CLS[per]] || { standards: [] }).standards; add.setAttribute("aria-label", "Add a standard"); add.append(new Option(offer.length ? "Another standard" : "Pick a standard", ""));
            all.forEach((s) => { if (!offer.includes(s.code)) add.append(new Option(s.code + (s.text ? " " + String(s.text).slice(0, 60) : ""), s.code)); }); add.onchange = () => { if (add.value) flip(add.value); };
            chips.replaceChildren(...offer.map((c) => chip(c, have.includes(c), () => flip(c), "std" + c)), add);
        };
        paint(); w.append(l, t, warn, el("span", "evLab", "Standard"), chips); return w;
    }
    function nameWarn() { const p = el("p", "evWarn"); p.setAttribute("role", "status"); p.hidden = true; p.check = (v) => { const n = namesIn(v, D.rosters); p.hidden = !n.length; p.textContent = n.length ? "Check for a student name: " + n.join(", ") + ". Counts work better here." : ""; }; return p; }
    return { el, btn, chip, badge, about, nameWarn, copyBtn, grow, fmtDay, kept, time };
}

/** Saving: entries wait a few seconds so a run of taps is one write, and stay on this device until the server has them.
    o: { key, demo, days (Map: document -> { ev }), send(document, entries), status(text, state), idle(), fire() }.
    A document is a day, or a page's own list; entries are merged into it one at a time. */
export function makeQueue(o) {
    const { demo, days, status } = o, wait = demo ? {} : kept(o.key) || {}, timers = new Map();
    const keep = () => { if (!demo) kept(o.key, Object.keys(wait).length ? wait : null); };
    async function flush(day) {
        clearTimeout(timers.get(day)); timers.delete(day); const ev = wait[day]; if (!ev) return;
        const sent = JSON.stringify(ev), slow = setTimeout(() => status("Kept on this device, waiting for wifi"), 5000);
        try {
            await o.send(day, JSON.parse(sent));
            Object.entries(JSON.parse(sent)).forEach(([id, e]) => { if (wait[day] && JSON.stringify(wait[day][id]) === JSON.stringify(e)) delete wait[day][id]; });
            if (wait[day] && !Object.keys(wait[day]).length) delete wait[day]; keep();
            if (!Object.keys(wait).length) o.idle(); else if (wait[day] && !timers.has(day)) timers.set(day, setTimeout(() => flush(day), 3000));
        } catch { status("Not saved yet. Kept on this device; it will try again.", "bad"); clearTimeout(timers.get(day)); timers.set(day, setTimeout(() => flush(day), 10000)); }
        finally { clearTimeout(slow); }
    }
    const flushAll = () => Object.keys(wait).forEach(flush);
    addEventListener("pagehide", flushAll); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushAll(); });
    /** Save one entry (new when id is null) and return its id. */
    function put(day, id, e) {
        id = id || K.newId(); const doc = days.get(day) || { ev: {} }, copy = JSON.parse(JSON.stringify(e)); delete copy.id;
        if (!copy.x) delete copy.x; const prev = (doc.ev || {})[id]; if (prev && prev.x && !copy.x) copy.x = 0;   // put back
        doc.ev = Object.assign({}, doc.ev, { [id]: copy }); days.set(day, doc);
        (wait[day] = wait[day] || {})[id] = copy; keep(); if (!demo) status("Saving…");
        clearTimeout(timers.get(day)); timers.set(day, setTimeout(() => flush(day), demo ? 200 : 4000)); o.fire(); return id;
    }
    return { put, wait, flushAll };
}
