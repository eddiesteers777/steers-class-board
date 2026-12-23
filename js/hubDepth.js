/* ==========================================
   Anchor Board — Depth Finder in the Student Hub's Arcade (Dec 22 2026): the cabinet, and opening and closing the dive.
   The game itself is js/depthDive.js (the full screen page), over js/depthSea.js (the ocean), js/depthLife.js (what lives
   there), js/depthSound.js and js/depthCore.js (prompts and judging). None of it loads until a student reaches for Play,
   so the Arcade opens as fast as before.

   The dive is one fixed box on the page's body, over the whole window, not inside the hub's own page: the hub draws that
   again now and then (a save, a new item), and the dive must not notice. Everything behind it is put away meanwhile (out
   of reach of keys and screen readers, not painted) and put back as it was.

   Round 2 (Dec 22): one-answer questions come from js/freshAll.js, the ones The Climb asks, loaded with the dive. If only
   those don't load, the dive still opens with the prompts they make up. A dive their teacher gave the class shows on the cabinet.

   makeDepth(ctx) -> { card(best), words(best), open(), view(), active(), busy(), stop() }
   ctx: { key, lk(), cl(), stds(), dives() -> { <standard>: feet }, given() -> { std, done } or null, add(run), xpFor(rights), redraw() }
========================================== */
import { el, btn, icon } from "./hubClimb.js?v=4";
import { topicOf } from "./findCore.js?v=2";
import { DEPTH_STDS, DIVE_STDS } from "./diveStds.js?v=1";
export { DEPTH_STDS, DIVE_STDS };

const FT = (n) => Number(n || 0).toLocaleString("en-US") + " ft";
/* The cabinet: the whole dive in one glance, from the bright surface to the dark, and the card itself is the deep water. */
const ART = '<svg viewBox="0 0 320 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
    '<linearGradient id="dpw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FE0E6"/><stop offset=".16" stop-color="#2FA9C6"/><stop offset=".45" stop-color="#12639B"/><stop offset=".78" stop-color="#0B2F66"/><stop offset="1" stop-color="#081B45"/></linearGradient>' +
    '<linearGradient id="dps" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9B8"/><stop offset="1" stop-color="#FFD27A"/></linearGradient>' +
    '<linearGradient id="dpr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="dph" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD27A"/><stop offset=".5" stop-color="#F2B33D"/><stop offset="1" stop-color="#B9761A"/></linearGradient>' +
    '<linearGradient id="dpb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF0C4" stop-opacity=".75"/><stop offset="1" stop-color="#FFF0C4" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="dpg" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#EAF9FF"/><stop offset=".5" stop-color="#8FD0EA"/><stop offset="1" stop-color="#1B5C8F"/></radialGradient>' +
    '<radialGradient id="dpl"><stop offset="0" stop-color="#9FF5E4" stop-opacity=".9"/><stop offset="1" stop-color="#9FF5E4" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="320" height="156" fill="url(#dpw)"/><path d="M0 0h320v13q-14 6-27 0t-27 0-27 0-27 0-27 0-27 0-27 0-27 0-27 0-27 0-27 0-23 0z" fill="url(#dps)"/>' +
    '<path d="M320 13q-14 6-27 0t-27 0-27 0-27 0-27 0-27 0-27 0-27 0-27 0-27 0-27 0-23 0" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2"/>' +
    '<g fill="url(#dpr)"><path d="M92 16h22l-34 96H34z"/><path d="M150 16h12l-8 84h-30z" opacity=".7"/><path d="M212 16h26l34 92h-44z" opacity=".8"/></g>' +
    '<path d="M196 46c22-14 58-14 80-3 7 3 13 2 18-3 1 6-1 10-4 13 4 2 7 6 7 11-7-2-13-5-19-9-20 9-52 9-70 3-6-2-13-6-12-12z" fill="#0A3F73" opacity=".62"/><path d="M238 56l-9 14 17-11z" fill="#0A3F73" opacity=".62"/>' +
    '<g fill="#BFEFF5" opacity=".8"><path d="M38 44l8-3-2 3 2 3zM52 51l8-3-2 3 2 3zM30 57l8-3-2 3 2 3zM60 38l8-3-2 3 2 3z"/></g>' +
    '<g transform="translate(132 84)"><path d="M34-2 170-38v82L34 12z" fill="url(#dpb)"/><path d="m-38-9-14-9v36l14-9z" fill="#C98722"/><path d="M-10-22h-14l-4 9h20z" fill="#D9982C"/><ellipse rx="41" ry="21" fill="url(#dph)"/><path d="M-39-5q38-9 77-2" fill="none" stroke="#FFE9B8" stroke-width="2" stroke-opacity=".8"/><circle cx="18" cy="-5" r="16.5" fill="url(#dpg)" stroke="#FFE3A6" stroke-width="3"/><path d="M9-12q5-6 12-5" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><g fill="#0B2559" stroke="#FFE3A6" stroke-width="2"><circle cx="-11" cy="1" r="4.5"/><circle cx="-25" cy="1" r="3.5"/></g><path d="M-22 21h38" stroke="#B9761A" stroke-width="4" stroke-linecap="round"/></g>' +
    '<g fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.5"><circle cx="72" cy="70" r="4"/><circle cx="64" cy="56" r="2.5"/><circle cx="76" cy="46" r="3"/></g>' +
    '<circle cx="266" cy="130" r="22" fill="url(#dpl)"/><circle cx="266" cy="130" r="3" fill="#D9FFF6"/><path d="M266 128q-3-15-17-14" fill="none" stroke="#3F6F9B" stroke-width="1.6"/><path d="M252 116c-13-7-31-3-36 9l-12-8 3 13-4 12 13-6c9 10 29 10 38-2l-10-3 11-4c1-5 0-8-3-11z" fill="#061535"/><circle cx="244" cy="121" r="1.8" fill="#9FF5E4"/>' +
    '<g fill="#9FF5E4"><circle cx="40" cy="128" r="1.4"/><circle cx="92" cy="140" r="1"/><circle cx="62" cy="112" r="1"/><circle cx="160" cy="138" r="1.3"/><circle cx="300" cy="104" r="1"/></g></svg>';

/* ---------- the browser's own full screen: asked for on the Play tap, quietly skipped where there is none (iPhone) ---------- */
export function makeFull() {
    const page = document.documentElement, ask = page.requestFullscreen || page.webkitRequestFullscreen, on = () => !!(document.fullscreenElement || document.webkitFullscreenElement); let ours = false;
    return {
        can: !!ask && (document.fullscreenEnabled !== false), on,
        /* The whole page, not only the dive: the hub's level-up card has to be able to show over it. */
        enter() { if (!ask || on()) return; try { ours = true; const p = ask.call(page, { navigationUI: "hide" }); if (p && p.catch) p.catch(() => { ours = false; }); } catch (e) { ours = false; } },
        /** Only if this game went full screen; a student who already had it keeps it. */
        exit() { if (!ours) return; ours = false; if (!on()) return; try { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ok */ } },
    };
}

/* ---------- loading: the game and its styles, once ---------- */
let loading = null;
function css() { return new Promise((done, fail) => { const href = new URL("../css/depth.css?v=2", import.meta.url).href, was = document.querySelector('link[href="' + href + '"]'); if (was && was.sheet) { done(); return; } if (was) was.remove(); const l = el("link"); l.rel = "stylesheet"; l.onload = () => done(); l.onerror = () => { l.remove(); fail(new Error("css")); }; l.href = href; document.head.append(l); }); }
function load() { return (loading = loading || Promise.all([import("./depthDive.js?v=2"), import("./freshAll.js?v=4").catch(() => null), css()]).then(([m, bank]) => ({ startDive: m.startDive, bank })).catch((e) => { loading = null; throw e; })); }

const SHELL = "position:fixed;inset:0;z-index:59;overflow:hidden;outline:0;color:#fff;background:linear-gradient(#8FD3E8,#2A9DBE 45%,#0C4F86);display:grid;place-items:center";
/** Everything behind the dive is put away. Returns the undo. */
function putAway(root) {
    const page = document.documentElement, was = page.style.overflow, off = [...document.body.children].filter((n) => n !== root && !n.inert && !n.classList.contains("cel") && !/^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(n.tagName));
    off.forEach((n) => { n.inert = true; }); page.style.overflow = "hidden"; page.classList.add("dive-on");
    return () => { off.forEach((n) => { n.inert = false; }); page.style.overflow = was; page.classList.remove("dive-on"); };
}

export function makeDepth(ctx) {
    let G = null;   // { root, full, back(), game (js/depthDive.js, once it has loaded), eye }
    const mine = () => { const s = ctx.stds() || {}, f = (l) => (l || []).filter((x) => DIVE_STDS.includes(x)); return { now: f(s.now), old: f(s.old) }; };

    function open() {
        if (G) return; const me = G = { root: el("div", "dive"), full: makeFull(), game: null }; me.full.enter();
        const r = me.root; r.setAttribute("role", "dialog"); r.setAttribute("aria-modal", "true"); r.setAttribute("aria-label", "Depth Finder"); r.tabIndex = -1;
        /* Its styles are still on the way, so the first look is set here: the same water the game opens on. */
        r.style.cssText = SHELL;
        try { ctx.redraw(); } catch (e) { console.error(e); }   // the page behind; the dive doesn't need it
        document.body.append(r); me.back = putAway(r); r.focus({ preventScroll: true });
        /* "Try it on" on the level-up card opens the character panel, which lives on the page behind: the dive makes way. */
        me.eye = new MutationObserver((l) => { if (G === me && l.some((x) => [...x.addedNodes].some((n) => n.classList && n.classList.contains("hs-wrap")))) leave(); }); me.eye.observe(document.body, { childList: true });
        me.key = (ev) => { if (G === me && !me.game && ev.key === "Escape" && !me.full.on()) { ev.preventDefault(); leave(); } }; document.addEventListener("keydown", me.key);   // before the game is there to listen itself
        begin(me);
    }
    async function begin(me) {
        const out = () => { const b = btn("pbtn ghost", "Back to the Arcade", leave); b.style.cssText = "margin-top:14px;color:#081B45"; return b; }, wait = el("p", null, "Getting your sub ready…"); wait.setAttribute("role", "status"); wait.style.cssText = "font:700 1.3rem var(--display,sans-serif);color:#04142E;text-align:center"; me.root.replaceChildren(wait);
        const slow = setTimeout(() => { if (G === me && wait.isConnected) wait.append(document.createElement("br"), out()); }, 2500);   // a slow download can be left too
        let m = null; try { m = await load(); } catch (e) { m = null; } clearTimeout(slow); if (G !== me) return;
        if (m) { me.root.replaceChildren(); try { me.game = m.startDive(me.root, { ctx, stds: mine, bank: m.bank, bests: ctx.dives || (() => ({})), given: ctx.given || (() => null), full: me.full, best: me.best || best, leave }); } catch (e) { console.error(e); me.game = null; } if (me.game) return; }
        const w = el("div"); w.setAttribute("role", "alert"); w.style.cssText = "display:grid;gap:14px;justify-items:center;text-align:center;padding:20px;color:#04142E;font-weight:600";
        const again = btn("pbtn go", "Try again", () => begin(me)); w.append(el("h2", null, "The dive didn't load"), el("p", null, "Check the wifi and try again."), again, out()); me.root.className = "dive"; me.root.style.cssText = SHELL; me.root.replaceChildren(w); again.focus();
    }
    /** Takes the dive down. The prompts they finished are handed to the Arcade first (js/depthDive.js does that once). */
    function shut() { const me = G; if (!me) return false; G = null; me.eye.disconnect(); document.removeEventListener("keydown", me.key); try { if (me.game) me.game.stop(); } catch (e) { console.error(e); } me.root.remove(); me.back(); me.full.exit(); return true; }
    function leave() { if (!shut()) return; ctx.redraw(); const p = document.querySelector(".hn-cab-depth .ar-play"); if (p) p.focus({ preventScroll: true }); }

    let best = 0;
    return {
        /** What the hub's own page holds meanwhile. Nobody sees it. */
        view: () => el("section", "ar-game dp-away"), open, active: () => !!G, busy: () => !!G && !(G.game && G.game.over()), stop() { shut(); },
        /** What it is, in words (the Arcade's card, and its machine in the Arcade Hall), or null when none of the class's standards have a dive. ft: their deepest. due: what a dive from their teacher is on. */
        words(ft) {
            best = +ft || 0; const s = mine(), g = ctx.given ? ctx.given() : null, due = g && DIVE_STDS.includes(g.std) && !g.done; if (!s.now.length && !s.old.length && !due) return null;
            return { tag: "Go deep", d: "Seven prompts. Some have one right answer, and some you make up. Harder math goes deeper.", best: ft ? FT(ft) : "", due: due ? (topicOf(g.std) || g.std).replace(/ ([=+]) /g, "\u00a0$1\u00a0") : "" };
        },
        /** The Arcade's cabinet, or null when none of the class's standards have a dive. */
        card(ft) {
            const w = this.words(ft); if (!w) return null;
            const c = el("article", "ar-cab hn-cab hn-cab-depth"), art = el("div", "ar-art"), t = el("div", "ar-cabt"), foot = el("div", "ar-cabf"), bl = el("span", "ar-best"); art.innerHTML = ART; c.style.background = "linear-gradient(180deg,#081B45 45%,#040E28)"; art.style.cssText = "border:0;height:150px;background:none";
            t.append(el("span", "ar-tag", w.tag), el("h3", null, "Depth Finder"), el("p", null, w.d)); if (w.due) { const n = el("p", "dv-due", "From your teacher: " + w.due); n.style.cssText = "display:inline-block;margin-top:8px;padding:5px 12px;border-radius:99px;background:#F2B33D;color:#2E2100;font-weight:700"; t.append(n); }
            bl.append(icon("star"), el("span", null, w.best ? "Deepest: " + w.best : "New")); const play = btn("ar-play", null, open), early = () => { load().catch(() => {}); }; play.onpointerenter = early; play.onfocus = early;
            play.append(icon("play"), el("span", null, "Play")); play.setAttribute("aria-label", "Play Depth Finder"); foot.append(bl, play); c.append(art, t, foot); return c;
        },
    };
}
