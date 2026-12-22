/* ==========================================
   Anchor Board — Student hub, level-up moments (Dec 16 2026, with the Arcade).
   When a student opens the hub and something new happened since they last looked (a topic lock cracked in class, so a
   new level; a new badge; XP that opened a new character piece), a card celebrates it once: "While you were away".
   The same card shows right after an Arcade save opens a new piece.

   Nothing is saved anywhere for this: what they last saw is kept in this browser only (localStorage), compared with
   the record the hub server already sends (functions-hub/core.js slimKid). The first visit only remembers; it never
   celebrates old news. Confetti is drawn here on a canvas (no outside code). Sounds are made here with the browser's
   own Web Audio (no sound files), and they are off until the student turns them on.
========================================== */
import * as PC from "./profileCore.js?v=2";
import * as Buddy from "./buddy.js?v=2";
import * as C3 from "./char3d.js?v=3";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } } };
const reduce = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

/** What a student has, for comparing: { xp, lv, locks: [labels], b: [badges], pieces: [part key + index] }. Pure. */
export function snap(me) {
    const kid = me || {}, t = Object.values(kid.t || {}), b = Array.isArray(kid.b) ? kid.b.slice() : [];
    const lv = t.filter(PC.cracked).length, who = { xp: +kid.xp || 0, lv, b }, pieces = [];
    Buddy.PARTS.forEach(([pk, , list]) => list.forEach(([, need], i) => { if (need && Buddy.earned(need, who)) pieces.push(pk + i); }));
    return { xp: who.xp, lv, locks: t.filter(PC.cracked).map((x) => x.l || "").filter(Boolean), b, pieces };
}
/** What is new in cur since prev: { lv, locks, badges, pieces: [{ part, name }], xp }, or null when nothing worth a card. */
export function newsSince(prev, cur) {
    if (!prev || !cur) return null;
    const had = new Set(prev.pieces || []), hadB = new Set(prev.b || []), hadL = new Set(prev.locks || []);
    const pieces = [];
    Buddy.PARTS.forEach(([pk, part, list]) => list.forEach(([name], i) => { if (cur.pieces.includes(pk + i) && !had.has(pk + i)) pieces.push({ part, name }); }));
    const out = { lv: cur.lv > (prev.lv || 0) ? cur.lv : 0, locks: cur.locks.filter((l) => !hadL.has(l)), badges: cur.b.filter((x) => !hadB.has(x)), pieces, xp: Math.max(0, cur.xp - (+prev.xp || 0)) };
    return out.lv || out.badges.length || out.pieces.length ? out : null;
}

/** Remembers what this student has now; returns what is new since last time (null on the first visit). */
export function checkIn(key, me) {
    const cur = snap(me), prev = ls.get(key);
    ls.set(key, cur);
    return newsSince(prev, cur);
}

/* ---------- sound (off until they turn it on; js/hubArcade.js has the switch) ---------- */
const SOUND_KEY = "anchorboard-hub-sound";
export const soundOn = () => ls.get(SOUND_KEY) === 1;
export const setSound = (on) => ls.set(SOUND_KEY, on ? 1 : 0);
let ac = null;
const NOTES = { in: [[660, 0], [880, 0.09], [1320, 0.18]], miss: [[300, 0], [240, 0.12]], tap: [[520, 0]], win: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]] };
export function play(kind) {
    if (!soundOn()) return;
    try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        const t0 = ac.currentTime + 0.01;
        (NOTES[kind] || NOTES.tap).forEach(([f, at]) => {
            const o = ac.createOscillator(), g = ac.createGain();
            o.type = kind === "miss" ? "triangle" : "sine"; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(kind === "tap" ? 0.05 : 0.12, t0 + at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + (kind === "tap" ? 0.08 : 0.22));
            o.connect(g).connect(ac.destination); o.start(t0 + at); o.stop(t0 + at + 0.3);
        });
    } catch (e) { /* no audio here */ }
}

/* ---------- confetti, drawn on a canvas over the given box ---------- */
const COLORS = ["#F2B33D", "#FFD27A", "#7FAEDD", "#B9D3EE", "#1F9D61", "#FFFFFF"];
export function confetti(host, n = 120) {
    if (reduce() || !host) return;
    const c = el("canvas", "cel-conf"); host.append(c);
    const fit = () => { c.width = host.clientWidth * (devicePixelRatio || 1); c.height = host.clientHeight * (devicePixelRatio || 1); };
    fit();
    const ctx = c.getContext("2d"), W = () => c.width, H = () => c.height, s = devicePixelRatio || 1;
    const bits = Array.from({ length: n }, () => ({ x: W() * (0.3 + Math.random() * 0.4), y: H() * 0.42, vx: (Math.random() - 0.5) * 16 * s, vy: (-6 - Math.random() * 12) * s,
        w: (6 + Math.random() * 6) * s, h: (9 + Math.random() * 8) * s, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, col: COLORS[Math.floor(Math.random() * COLORS.length)] }));
    let t = 0;
    (function step() {
        if (!c.isConnected) return;
        ctx.clearRect(0, 0, W(), H()); t++;
        bits.forEach((p) => { p.vy += 0.35 * s; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col; ctx.globalAlpha = Math.max(0, 1 - t / 160); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); });
        if (t < 170) requestAnimationFrame(step); else c.remove();
    })();
}

const ICON = {
    gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8S10.5 3 7.8 4.2 9 8 12 8zM12 8s1.5-5 4.2-3.8S15 8 12 8z"/>',
    open: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 7.6-1.8"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
};
const icon = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };

/**
 * The card. opts: { kick, news, nm, lk, onTry() (opens their character; shown when a new piece came), onClose() }.
 * Returns a close function.
 */
export function show(opts) {
    const n = opts.news, wrap = el("div", "cel"); wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    const card = el("div", "cel-card"), burst = el("div", "cel-burst");
    const look = opts.lk && Buddy.validLook(opts.lk) ? opts.lk : Buddy.seedLook(opts.nm || "");
    const ch = el("div", "cel-char"), chs = el("div", "cel-stage"); ch.append(chs); const c3 = C3.character(ch, chs, look, { size: 170, high: 130, up: 53, drag: true });
    const title = n.lv ? "Level " + n.lv + "!" : n.pieces.length ? "New gear!" : "New badge!";
    const why = n.lv && n.locks.length ? "You cracked the lock on " + n.locks.slice(0, 2).join(" and ") + "." : n.pieces.length ? (n.xp ? "Your " + n.xp.toLocaleString() + " new XP opened something to wear." : "You opened something new to wear.") : "";
    card.append(burst, ch, el("p", "hb-kick", opts.kick || "Nice work"), el("h2", null, title));
    if (why) card.append(el("p", "cel-why", why));
    const list = el("div", "cel-list");
    n.pieces.slice(0, 3).forEach((p) => { const r = el("div", "cel-row"), ic = el("span", "cel-ic"); ic.append(icon("gift")); const t = el("span"); t.append(el("b", null, "New " + p.part.toLowerCase() + ": " + p.name), el("small", null, "Now in Make it yours")); r.append(ic, t); list.append(r); });
    n.badges.slice(0, 2).forEach((b) => { const r = el("div", "cel-row"), ic = el("span", "cel-ic"); ic.append(icon("star")); const t = el("span"); t.append(el("b", null, (Buddy.BADGE_NAMES[b] || "New") + " badge"), el("small", null, "On your trophy wall in My stats")); r.append(ic, t); list.append(r); });
    if (n.pieces.length > 3) list.append(el("p", "cel-more", "+" + (n.pieces.length - 3) + " more to try on"));
    if (list.childNodes.length) card.append(list);
    const btns = el("div", "cel-btns" + (n.pieces.length && opts.onTry ? "" : " one"));
    const close = () => { c3.stop(); wrap.remove(); document.removeEventListener("keydown", esc); if (opts.onClose) opts.onClose(); };
    const esc = (e) => { if (e.key === "Escape") close(); };
    const keep = btn("pbtn ghost", "Keep going", close);
    btns.append(keep);
    if (n.pieces.length && opts.onTry) btns.append(btn("pbtn go", "Try it on", () => { close(); opts.onTry(); }));
    card.append(btns); wrap.append(card); document.body.append(wrap);
    document.addEventListener("keydown", esc);
    setTimeout(() => { c3.onUp = () => c3.play("cheer"); if (ch.isConnected) c3.play("cheer"); confetti(wrap); play("win"); (btns.lastChild || keep).focus(); }, 60);
    return close;
}
