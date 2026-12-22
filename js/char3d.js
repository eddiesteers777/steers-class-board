/* ==========================================
   Anchor Board — one student's own character on the Student hub: real 3D where the Chromebook can, the drawing where it can't
   (Dec 21; Eddie: "look at current design and make it better like a real video game").

   Pages use this small file; js/buddy3d.js and three.js (about 180 KB together, compressed) load after the page is up, and only for a signed-in
   student's own character. The drawing (js/buddy.js) shows first and stays if there's no 3D graphics, if Data Saver is on
   or if this device proved too slow (remembered for three days, then tried again).
   character(): a character in a box. room(): the dressing room, a big one to turn round while they dress up or shop.
   picture(): a small still picture for a tile. localStorage "anchor-3d": "off" never, "on" skips the first check, "force" also never gives up for being slow (previews).
========================================== */
import * as Buddy from "./buddy.js?v=2";

const KEY = "anchor-3d", REST_MS = 3 * 864e5;
let api = null, st = "idle";           // idle, loading, on, off
const chars = new Set(), when = [], ends = [];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const mem = { get() { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } }, set(v) { try { localStorage.setItem(KEY, v); } catch { /* private window: decided again next time */ } } };

/** Should this device try? Pure but for the canvas it tests with. (The class waiting room asks too: js/buddyLobby.js.) */
export function can() {
    const m = mem.get(); if (m === "force" || m === "on") return true; if (m === "off") return false;
    if (/^slow:/.test(m) && Date.now() - +m.slice(5) < REST_MS) return false;
    const n = navigator; if ((n.connection && n.connection.saveData) || (n.deviceMemory && n.deviceMemory < 2)) return false;
    try {
        const g = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }); if (!g) return false;
        const info = g.getExtension("WEBGL_debug_renderer_info"), who = info ? String(g.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ""; if (/swiftshader|llvmpipe|software|basic render/i.test(who)) return false;   // no real graphics chip in use
        const x = g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); return true;
    } catch { return false; }
}
export const is3d = () => st === "on";
/** Run fn once 3D is ready (now, if it already is). Never runs when this device stays with the drawing. */
export function onReady(fn) { if (st === "on") fn(); else if (st !== "off") { when.push(fn); boot(); } }
function boot() {
    if (st !== "idle") return; st = "loading";
    const go = async () => {
        if (!can()) { st = "off"; when.length = 0; return; }
        try { const m = await import("./buddy3d.js?v=3"); m.start(gone); api = m; st = "on"; when.splice(0).forEach((f) => { try { f(); } catch (e) { console.error(e); } }); }
        catch (e) { console.warn("3D character not loaded:", e); st = "off"; when.length = 0; }   // offline, or an old browser: the drawing stays
    };
    if (typeof requestIdleCallback === "function") requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 600);
}
/** Run fn if the 3D ever stops while the page is open (Dec 22: a panel that was showing 3D pictures draws itself again). */
export function onGone(fn) { ends.push(fn); }
/** The 3D stopped (too slow, or the graphics were taken away): every character goes back to the drawing. */
function gone(why) { st = "off"; api = null; if (why === "slow") mem.set("slow:" + Date.now()); seen.clear(); chars.forEach((c) => c.back()); if (R) R.lost(); setTimeout(() => ends.forEach((f) => { try { f(); } catch (e) { console.error(e); } }), 0); }

const accent = () => { const c = getComputedStyle(document.body).getPropertyValue("--amber").trim(); return /^#[0-9a-f]{6}$/i.test(c) ? c : "#F2B33D"; };

/**
 * A character in box. stage: where its drawing goes (inside box). opts: { size (the drawing's height), move, delay, plinth, drag, tap, keys, high, up }.
 * Returns { look(lk), turn(deg), play(move), wear(on), focus(part), pause(yes), is3d(), stop() }; box._c3 is the same thing.
 */
export function character(box, stage, lk, opts = {}) {
    let v = null, on = null, dead = false, paused = false;
    const draw = () => { stage.innerHTML = Buddy.svg(lk, { size: opts.size || 230 }); };
    draw();
    if (opts.move) setTimeout(() => { if (!v && stage.isConnected) Buddy.animate(stage, { move: opts.move, delay: opts.delay || 0 }); }, 0);
    const up = (tries = 0) => {
        if (dead || v || st !== "on") return;
        if (!box.isConnected) { if (tries < 20) setTimeout(() => up(tries + 1), 250); return; }
        v = api.show(box, { lk, on, high: opts.high, up: opts.up, plinth: opts.plinth ? accent() : null, drag: opts.drag, tap: opts.tap, keys: opts.keys }); if (!v) return;
        v.paused = paused; box.classList.add("b3-on"); stage.replaceChildren(); if (opts.move) v.play(opts.move, 0.25);
        if (h.onUp) h.onUp();
    };
    const h = {
        look(x) { if (x === lk) return; lk = x; if (v) v.dress(x); else Buddy.restyle(stage, x); },
        turn(deg) { if (v) v.face(deg); else Buddy.turnTo(stage, deg); },
        play(m) { if (v) v.play(m); else Buddy.animate(stage, { move: m }); },
        wear(x) { on = Object.assign({}, x || {}); if (v) v.wear(on); },
        focus(k) { if (v) v.focus(k); }, pause(p) { paused = p; if (v) { v.paused = p; if (!p) v.turn(0); } },
        is3d: () => !!v,
        back() { if (dead || !v) return; v = null; box.classList.remove("b3-on"); draw(); Buddy.animate(stage); if (h.onDown) h.onDown(); },
        stop() { dead = true; chars.delete(h); if (v) v.stop(); v = null; },
        view: () => v,
    };
    chars.add(h); box._c3 = h; onReady(() => up());
    return h;
}

/* ---------- the dressing room ---------- */
let R = null;
const TAPS = ["wave", "cheer", "dance", "hop"];
/**
 * Show (or change) the dressing room beside the open panel. o: { lk, on, nm, title (an element or null), note, part ("head", "body", "feet"), yaw, dress(box, on) }.
 * True when it's up; false on a device that stays with the drawing (the page then works the way it did before).
 */
export function room(o) {
    if (st !== "on") return false;
    if (!R) {
        const w = el("div", "dr"), fig = el("div", "dr-fig"), stage = el("div", "dr-stage"), tag = el("div", "dr-tag"), hint = el("p", "dr-hint");
        fig.tabIndex = 0; fig.setAttribute("role", "img"); fig.setAttribute("aria-label", "Your character. Drag, or use the arrow keys, to turn it round.");
        const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = '<path d="M4 12c0-2.2 3.6-4 8-4s8 1.8 8 4-3.6 4-8 4"/><path d="M14.5 13 12 16l2.5 3"/>';
        hint.append(s, el("span", null, "Drag to spin")); fig.append(stage); w.append(fig, tag, hint); document.body.append(w); document.body.classList.add("dr-open");
        let n = 0; const c = character(fig, stage, o.lk, { size: 300, plinth: true, drag: true, keys: true, high: 132, up: 48, tap: (v) => { v.play(TAPS[n++ % TAPS.length]); } });
        R = { w, fig, tag, c, lk: o.lk, part: "body", yaw: null, key: "", lost() { closeRoom(); } };
        chars.forEach((x) => { if (x !== c) x.pause(true); });
        requestAnimationFrame(() => w.classList.add("in"));
    }
    if (o.dress) o.dress(R.fig, o.on || {}); else R.c.wear(o.on);
    if (o.lk !== R.lk) { R.lk = o.lk; R.c.look(o.lk); R.c.play("hop"); }
    const yaw = o.yaw != null ? o.yaw : null, part = o.part || "body";
    if (yaw !== R.yaw) { R.yaw = yaw; R.c.turn(yaw == null ? undefined : yaw); }
    if (part !== R.part) { R.part = part; R.c.focus(part); }
    const key = [o.nm, o.title ? o.title.textContent : "", o.note || ""].join("|");
    if (key !== R.key) { R.key = key; R.tag.replaceChildren(el("b", null, o.nm || "")); if (o.title) R.tag.append(o.title); if (o.note) R.tag.append(el("small", null, o.note)); }
    return true;
}
export const roomPlay = (m) => { if (R) R.c.play(m); };
export function closeRoom() {
    if (!R) return; const r = R; R = null; document.body.classList.remove("dr-open"); r.w.classList.add("out"); r.w.classList.remove("in");
    chars.forEach((x) => { if (x !== r.c) x.pause(false); }); setTimeout(() => { r.c.stop(); r.w.remove(); }, 230); if (api) api.tidy();
}

/* ---------- small pictures ---------- */
const seen = new Map(), last = new Map();   // finished pictures by what they show; the last one in each spot
/**
 * A still picture in box: 3D when it can be (the last one in this spot shows while the new one is drawn), else svg().
 * spot: this tile's name. what: { lk, face, yaw } or { id }.
 */
export function picture(box, spot, w, h, what, svg) {
    if (st !== "on") { box.innerHTML = svg(); return; }
    const key = JSON.stringify(what) + w, c = document.createElement("canvas"); c.className = "b3p"; c.style.width = w + "px"; c.style.height = h + "px"; c.setAttribute("aria-hidden", "true"); box.append(c);
    const put = (from) => { c.width = from.width; c.height = from.height; c.getContext("2d").drawImage(from, 0, 0); };
    if (seen.has(key)) { put(seen.get(key)); last.set(spot, seen.get(key)); return; }
    if (last.has(spot)) put(last.get(spot));
    const made = document.createElement("canvas");
    api.picture(Object.defineProperty(made, "isConnected", { get: () => c.isConnected }), w, h, what, () => { seen.set(key, made); last.set(spot, made); if (seen.size > 160) seen.delete(seen.keys().next().value); put(made); c.classList.add("in"); });
}
