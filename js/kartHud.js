/* ==========================================
   Anchor Board — what a driver sees over the picture in kart country (Dec 26 2026, QUEUE 404): speed and drift, the place, the time, the small map, what is near, the flow chain, one message at a time, the first
   drive's key hints, and the touch buttons. The page round it (menus, garage, saving) is js/kartPage.js; the look is css/kart.css.

   The middle of the picture stays clear: the road is there. Upper left: what they are in (their place, or what they are doing). Upper right: the time, beside the page's own buttons. Lower left: the small map
   (js/kartMiniMap.js). Lower right: speed, with the drift ring round it. Messages come high in the middle, over the sky. What is near stands low in the middle, under the kart.

     makeHud(o) -> hud            o: { calm, trail (what color the best drift is), told: [ids of the hints that are done], done(id) (one more is), go() (they tapped what is near), use() (they tapped the item in hand) }
       hud.root, hud.set(h, now)  once a picture; h: a mode's hud() (tools/hub/world-mock/karts/PLAN.md). Only what changed is touched: about a tenth of a millisecond
       hud.hear(list, h)          mode.ev; hud.say(m) a message of the page's own; hud.start(spec, names) a new drive; hud.size(); hud.trail(color); hud.touch(on); hud.mini; hud.clear(); hud.end()
     makeTalk() -> { hear(m), hold(m), tick(t), clear(), size }         which message is up: rules only, so node tests it (tools/hub/kart-page.test.mjs)
     wordsFor(ev, h, touch) -> a message { t, d, p (how much it matters), ms, key, mark } or null
     makeTouch(o) -> { root, on(yes), read() }      o: { send({ steer, gas, brake, drift }), calm }: the slide pad, Drift and the brake
     icon(name), clock(seconds), nth(n), MPH
========================================== */
import { makeMini } from "./kartMiniMap.js?v=1";
import { ITEMS } from "./kartItems.js?v=3";
const NS = "http://www.w3.org/2000/svg", TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const ICON = {
    x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', menu: '<path d="M5 7h14M5 12h14M5 17h14"/>', play: '<path d="M8 5l11 7-11 7z"/>', again: '<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4h-4"/>', flag: '<path d="M6 21V4M6 5c5-3 7 2 12-.5v8C13 15 11 10 6 13"/>',
    map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>', garage: '<path d="M4 20V10l8-5 8 5v10M8 20v-7h8v7M8 16.5h8"/>', stamp: '<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.3 2.6 2.6 4.8-5.4"/>', camera: '<path d="M4 8h4l1.6-2.5h4.8L16 8h4v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9 18 18M18 6l-2.1 2.1M8.1 15.9 6 18"/>', keys: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 10.5h.01M11 10.5h.01M15 10.5h.01M8 14h8"/>', out: '<path d="M14 4h5v16h-5M4 12h10M10 8l4 4-4 4"/>', road: '<path d="M7 20 10 4M17 20 14 4M12 6v2.5M12 11v2.5M12 16v2.5"/>',
    kart: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6M3 13l3-3h5l2-4h3l1 5 4 2v2"/>', tire: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.600"/><path d="M12 3v5.400M12 15.600V21M3 12h5.400M15.600 12H21"/>', engine: '<path d="M5 9h3l2-2h5v3h3l2 2v5h-4l-2 2H8l-3-3zM12 7V4M9 4h6M2 10v6"/>', paint: '<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.600-1.500.300-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><path d="M8 10h.01M12 7.500h.01M16 10h.01"/>', ok: '<path d="M5 13l4 4L19 7"/>',
    save: '<path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14"/>', turn: '<path d="M8 20V9a4.5 4.5 0 0 1 9 0v5M13.5 11 17 14.5 20.5 11"/>', medal: '<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 10 6 4h4l2 4.6L14 4h4l-2.5 6"/>', star: '<path d="m12 4.5 2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2L4.5 10l5.2-.7z"/>', panel: '<path d="M5 5h14v10H5zM12 15v5M9 20h6"/>', pin: '<path d="M12 21c4-5 6-8 6-11a6 6 0 0 0-12 0c0 3 2 6 6 11z"/><circle cx="12" cy="10" r="2"/>', box: '<path d="M5 8.5h14V20H5zM5 12.500h14M12 8.500V3M12 3l5 1.900-5 1.900"/>', ring: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="3.7"/><path d="M12 3.400v4.900M12 15.700v4.900M3.400 12h4.900M15.700 12h4.900"/>', puff: '<path d="M4 9.500 13 5v14l-9-4.500zM8.500 7.200v9.600M13 10.200h3v3.600h-3M18.600 9.300l2-1.200M19 12h2.500M18.600 14.700l2 1.200"/>', line: '<path d="M3.500 5C10 5 11 8.500 11 11.500V15a3.700 3.700 0 0 0 7.400 0v-2.600M15.900 14.900l2.500-2.700 2.500 2.700"/>', sail: '<path d="M12 4v15.500M10.400 5.500C6.200 8 4.600 12 4 16.200h6.400zM13.600 5.500C17.800 8 19.400 12 20 16.200h-6.400zM5.500 19.500h13"/>',
    ghost: '<path d="M6 20V11a6 6 0 0 1 12 0v9l-3-2-3 2-3-2z"/><path d="M10 11.5h.01M14 11.5h.01"/>',
};
export const icon = (k) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "kt-i"); s.innerHTML = ICON[k] || ""; return s; };
export const MPH = 2.236936, nth = (n) => ["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0];
/** 83.42 -> "1:23.42", 27.4 -> "27.40"; digits: how many after the point. */
export const clock = (s, digits = 2) => { if (!(s >= 0) || s > 5999) return "–"; const k = 10 ** digits, v = Math.round(s * k) / k, m = Math.floor(v / 60), r = (v - m * 60).toFixed(digits); return m ? m + ":" + r.padStart(digits + 3, "0") : r; };
const many = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ","), far = (m) => (m < 10 ? Math.round(m * 10) / 10 : Math.round(m)) + " m", MEDAL = { gold: "Gold", silver: "Silver", bronze: "Bronze" };
/** A score with its unit, as words. */
export const score = (v, unit) => (v == null ? "" : unit === "s" ? clock(v) + " s" : unit === "m" ? far(v) : many(v) + (unit ? " " + (v === 1 && /^(pin|goal)s$/.test(unit) ? unit.slice(0, -1) : unit) : ""));

/* ---------- one message at a time ---------- */
/** p: 5 stop and look (wrong way, final lap), 4 the end of something, 3 something found or done, 2 where you are, 1 small talk. A message that matters more cuts a lesser one short, after half a second; the lesser ones
    wait their turn, not for long (what happened ten seconds ago isn't news), and are quicker when others wait. The same key takes the place of its older one. */
export function makeTalk() {
    const line = []; let up = null, since = 0, fresh = false, redo = false, stuck = null;
    return {
        hear(m, t) { if (!m) return; const q = { p: 2, ms: 2200, d: "", mark: "", key: "", ...m, by: t + (m.p >= 4 ? 7000 : 3500) }; if (q.key) { if (up && up.key === q.key) { Object.assign(up, q); since = t; redo = true; return; } const i = line.findIndex((x) => x.key === q.key); if (i >= 0) line.splice(i, 1); } line.push(q); line.sort((a, b) => b.p - a.p); if (line.length > 4) line.length = 4; },
        /** Stays until it is taken away with hold(null). */
        hold(m) { if (!m) stuck = null; else if (!stuck || stuck.from !== m) stuck = { p: 5, d: "", mark: "", key: "", ...m, from: m }; },
        tick(t) {
            fresh = redo; redo = false; const was = up; for (let i = line.length - 1; i >= 0; i--) if (line[i].by < t) line.splice(i, 1);
            if (stuck) { if (up !== stuck) { fresh = true; if (up && up.p >= 4 && t - since < up.ms) line.unshift({ ...up, by: t + 6000 }); up = stuck; since = t; } return up; } if (up && !up.ms) up = null;
            if (up) { const age = t - since; if (age >= (line.length ? Math.min(up.ms, 1500) : up.ms) || (line.length && line[0].p > up.p && age > 500)) up = null; } if (!up && line.length) { up = line.shift(); since = t; } if (up !== was) fresh = true; return up;
        },
        clear() { line.length = 0; up = stuck = null; }, get size() { return line.length; }, get fresh() { return fresh; },
    };
}
/** What there is to say about something that happened. h: the picture's numbers. */
export function wordsFor(e, h = {}, touch = false) {
    switch (e.t) {
        case "start": return e.good > 0 ? { t: e.good > 1 ? "Great start" : "Good start", p: 2, ms: 1300, key: "start" } : null;
        case "lap": return { t: "Lap " + e.n + "  " + clock(e.time), d: e.best ? "Your best lap" : "", p: 4, ms: 2600, key: "lap", mark: e.best ? "star" : "" };
        case "final": return { t: "Final lap", p: 5, ms: 2200, key: "final", mark: "flag" };
        case "finish": { const r = e.result || {}; return { t: r.place && (h.of || 0) > 1 ? "You finished " + r.place + nth(r.place) : "Finished", d: clock(r.time), p: 5, ms: 2600, key: "finish", mark: "flag" }; }
        case "begin": { if (e.kind === "bend") return null; const q = h.doing || {}; return { t: q.t || e.name || "Go", d: q.goalWords || (typeof q.goal === "string" ? q.goal : ""), p: 4, ms: 2400, key: "doing" }; }
        case "end": { const r = e.result || {}, gap = r.by ? "By " + r.by + " m" : ""; if (e.kind === "dash") return { t: r.place === 1 ? "You beat " + r.name : r.name + " was first", d: gap, p: 4, ms: 2800, key: "doing", mark: r.place === 1 ? "flag" : "" };
            if (r.theirs != null) return { t: r.score + " to " + r.theirs, d: r.won ? "Your side wins" : r.even ? "A draw" : "The other side wins", p: 4, ms: 3200, key: "doing", mark: r.won ? "flag" : "" }; const q = r.t || e.name || (h.doing && h.doing.t) || ""; return { t: (q ? q + "  " : "") + score(r.score, r.unit), d: [MEDAL[r.medal] ? MEDAL[r.medal] + " medal" : "", r.record ? "Your best so far" : ""].filter(Boolean).join(", "), p: 4, ms: 3200, key: "doing", mark: MEDAL[r.medal] ? "medal " + r.medal : r.record ? "star" : "" }; }
        case "back": return { t: "Back on the road", d: "", p: 3, ms: 1500, key: "wrong", mark: "road" };
        case "miss": return e.what === "ring" ? { t: "Missed a ring", d: "Plus " + (e.add || 2) + " seconds", p: 3, ms: 1700, key: "ring" } : e.what === "parcel" ? (e.left ? { t: e.left === 1 ? "1 parcel left" : e.left + " parcels left", d: "Some fell off", p: 3, ms: 1900, key: "parcel" } : { t: "Every parcel fell off", d: "There are more where you started", p: 4, ms: 2800, key: "doing" }) : e.what === "leap" ? { t: "Back to the run-up", d: "Full speed over the edge", p: 4, ms: 2400, key: "miss" } : e.what === "fall" ? { t: "Back on the road", p: 2, ms: 1600, key: "miss" } : null;
        case "stamp": return { t: "A new stamp", d: (e.name ? e.name + ". " : "") + e.n + " of " + e.of, p: 4, ms: 3400, key: "stamp", mark: "stamp" };
        case "jump": return { t: (e.name ? e.name + "  " : "") + far(e.far), d: e.record ? "Your best here" : "", p: 3, ms: 2600, key: "jump", mark: "stars " + clamp(e.stars || 0, 0, 3) };
        case "find": return { t: "Panel found", d: (e.name ? e.name + ", " : "") + e.n + " of " + e.of, p: 3, ms: 2600, key: "find", mark: "panel" };
        case "strike": return e.spare ? { t: "Spare", p: 3, ms: 2000, key: "pins" } : e.n >= 10 || e.all ? { t: "Strike", p: 3, ms: 2000, key: "pins" } : e.n > 0 ? { t: e.n + (e.n === 1 ? " pin down" : " pins down"), p: 1, ms: 1500, key: "pins" } : null;
        case "goal": return e.yours === false ? { t: "They scored", d: e.now + " to " + e.theirs, p: 3, ms: 2000, key: "goal" } : { t: "Goal", d: e.theirs != null ? e.now + " to " + e.theirs : "", p: 3, ms: 2000, key: "goal" };
        case "got": { const q = e.me && ITEMS[e.item]; return q ? { t: q.t, d: (touch ? "Tap it. " : "Press E. ") + q.d, p: 4, ms: 3000, key: "item", mark: e.item } : null; }
        case "use": { const q = e.me && ITEMS[e.item]; return q ? { t: q.t, p: 4, ms: 1000, key: "item", mark: e.item } : null; }   // in the place of "Press E"
        case "place-in": return { t: e.name || "", d: "New on your map", p: 2, ms: 2600, key: "place", mark: "pin" };
        default: return null;
    }
}

/* ---------- the first drive's hints: each comes when it is useful, and goes once it is done ---------- */
const HINTS = {
    steer: [[["←", "→"], "Steer"], [null, "Slide your left thumb to steer"]], drift: [[["Space"], "Hop. Hold it in a bend to drift"], [null, "Hold Drift in a bend"]],
    boost: [[null, "Let go for a boost"], [null, "Let go for a boost"]], trick: [[["Space"], "As you leave a ramp: a trick"], [null, "Tap Drift as you leave a ramp"]],
};
/** Which hint is up. told: the ids that are done. Rules only. */
export function makeHints(told = [], done = () => {}) {
    const is = new Set(told); let up = "", at = 0, last = -6000, turned = 0, yaw = null, hot = 0, flew = false, shows = {};
    const learn = (id) => { if (is.has(id)) return; is.add(id); if (up === id) { up = ""; } done(id); };
    return {
        /** t: milliseconds of driving. ev: what happened. */
        tick(h, t, ev) {
            const me = h.dots && h.dots[0]; if (me) { if (yaw != null && up === "steer") turned += Math.abs(Math.atan2(Math.sin(me.yaw - yaw), Math.cos(me.yaw - yaw))); yaw = me.yaw; }
            if (turned > 0.5) learn("steer"); if (h.charge > 0.25 || h.tier > 0) learn("drift"); if (h.tier > 0) hot = t; if (h.boost > 0 && hot && t - hot < 400) { learn("boost"); hot = 0; } if (h.air > 0.55) flew = true;
            if (ev) for (const e of ev) if ((e.t === "link" && /trick/i.test(e.what || "")) || e.t === "trick") learn("trick");
            if (up) { if (t - at > (up === "boost" ? 3500 : 9000) || (up === "boost" && !h.tier)) { shows[up] = (shows[up] || 0) + 1; if (shows[up] >= 3) learn(up); up = ""; last = t; } return up; }
            if (!is.has("boost") && h.tier > 0) return (at = t), (up = "boost"); const gap = t - last; if (!is.has("steer")) { if (t > 900 && gap > 6000) { at = t; turned = 0; up = "steer"; } }
            else if (!is.has("drift")) { if (gap > 3500 && h.speed > 9 && !h.air) { at = t; up = "drift"; } } else if (!is.has("trick") && flew && !h.air) { if (gap > 6000) { at = t; flew = false; up = "trick"; } } return up;
        }, get left() { return Object.keys(HINTS).filter((k) => !is.has(k)); }, rest(t) { last = t; up = ""; },
    };
}

/* ---------- the picture's own words and dials ---------- */
/** The three stages of a drift. The third is the color of their own sparks. Never the color alone: each stage also closes one more third of the ring, and draws it thicker. */
export const STAGE = ["#8FD3FF", "#FFA14A", "#FFC94A"];
export function makeHud(o) {
    const root = el("div", "kt-hud"), box = (cls, ...kids) => { const e = el("div", cls); e.append(...kids); return e; }, words = (e) => { const n = document.createTextNode(""); let was = ""; e.append(n); return (s) => { if (s !== was) { was = s; n.data = s; } }; }, swap = (e, cls) => { let was = null; return (yes) => { yes = !!yes; if (yes !== was) { was = yes; e.classList.toggle(cls, yes); } }; }; root.setAttribute("aria-hidden", "true");
    // upper left: the race, or what they are doing
    const bPlace = el("b"), bNth = el("sup"), bOf = el("span"), lap = el("p"), race = box("kt-plate kt-race", box("kt-place", bPlace, bNth, bOf), lap), wPlace = words(bPlace), wNth = words(bNth), wOf = words(bOf), wLap = words(lap);
    const dT = el("b"), dN = el("strong"), dG = el("span"), dL = el("em"), dBar = el("i"), doing = box("kt-plate kt-doing", dT, box("kt-dn", dN, dG, dL), box("kt-line", dBar)), wDT = words(dT), wDN = words(dN), wDG = words(dG), wDL = words(dL);
    // upper right: the clock
    const tT = el("b"), tD = el("span"), time = box("kt-plate kt-time", tT, tD), wT = words(tT), wD = words(tD);
    // the message, and the count
    const sT = el("b"), sD = el("span"), sM = el("i"), say = box("kt-plate kt-say", sM, box("", sT, sD)), wST = words(sT), wSD = words(sD), count = el("div", "kt-count");
    // low in the middle: what is near, or a hint
    const nK = el("kbd", null, "Enter"), nT = el("b"), nD = el("span"), near = el("button", "kt-plate kt-near"), wNT = words(nT), wND = words(nD); near.type = "button"; near.tabIndex = -1; near.onclick = () => { if (o.go) o.go(); }; near.append(nK, box("", nT, nD)); const hint = el("div", "kt-plate kt-hint");
    // lower corners
    const map = el("canvas", "kt-mini"), dial = el("canvas", "kt-dial"), cP = el("b"), cX = el("strong"), cW = el("span"), cBar = el("i"), chain = box("kt-plate kt-chain", box("kt-cn", cP, cX), cW, box("kt-line", cBar)), wCP = words(cP), wCX = words(cX), wCW = words(cW), iB = el("b"), iS = el("span"), iBar = el("i"), iK = el("kbd", null, "E"), iPic = el("i", "kt-ip"), item = el("button", "kt-plate kt-item"), wIB = words(iB), wIS = words(iS), corner = box("kt-corner", chain, item, dial);
    item.type = "button"; item.tabIndex = -1; item.append(iPic, box("", iB, iS), iK, box("kt-line", iBar)); item.addEventListener("pointerdown", (e) => { e.preventDefault(); if (o.use) o.use(); });
    root.append(race, doing, time, say, count, near, hint, map, corner);
    const on = { race: swap(race, "on"), doing: swap(doing, "on"), time: swap(time, "on"), say: swap(say, "on"), near: swap(near, "on"), go: swap(near, "go"), hint: swap(hint, "on"), chain: swap(chain, "on"), bank: swap(chain, "bank"), item: swap(item, "on"), hand: swap(item, "hand"), gone: swap(chain, "gone"), final: swap(race, "final"), ahead: swap(tD, "ahead"), behind: swap(tD, "behind"), hurry: swap(doing, "hurry") };
    const mini = makeMini(map), talk = makeTalk(), hints = makeHints(o.told || [], o.done), g = dial.getContext("2d"), stage = STAGE.slice(); if (o.trail) stage[2] = o.trail; let D = 1, S = 0, key = -1, kind = "", touch = false, bankAt = -1e9, saidIs = null, drove = 0, prev = 0, hintIs = "", nearIs = "", partsN = -1, partsL = "", lastEv = null, dead = false, countT = 0, quietTo = 0;
    let wasPlace = -1, wasOf = -1, wasLap = "", wasTenth = -1, wasDelta = NaN, wasPts = -1, wasX = -1, wasLeft = -1, wasDone = "", wasBar = -1, wasGoal = "", begun = null, wasItem = "", wasUp = -1;

    const pop = (e) => { if (!o.calm) e.animate([{ scale: 1.28 }, { scale: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" }); };
    /** Speed in the middle, and round it the drift: three thirds that fill one after another. A boost runs down on the inside. */
    function drawDial(mph, tier, charge, boost, tow) {
        if (!(S > 20)) return;   // not laid out yet: size() has it drawn again
        const R = S / 2, c = Math.PI * 0.75, third = Math.PI * 0.5, gap = 0.075; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(R, R, R - 3, 0, TAU); g.fillStyle = "rgba(8,22,58,.8)"; g.fill(); g.lineWidth = 1.2; g.strokeStyle = "rgba(255,231,176,.42)"; g.stroke(); g.lineCap = "round";
        const r = R - S * 0.095; for (let i = 0; i < 3; i++) { const a = c + i * third + gap, b = c + (i + 1) * third - gap, full = tier > i, part = tier === i ? charge : 0; g.beginPath(); g.arc(R, R, r, a, b); g.lineWidth = S * 0.026; g.strokeStyle = "rgba(255,243,216,.2)"; g.stroke(); if (full || part > 0.02) { g.beginPath(); g.arc(R, R, r, a, full ? b : a + (b - a) * part); g.lineWidth = S * (0.036 + 0.014 * (full ? tier : i)); g.strokeStyle = tier ? stage[tier - 1] : stage[0]; if (!full) g.strokeStyle = stage[i]; g.stroke(); } }
        if (boost > 0.02) { g.beginPath(); g.arc(R, R, r - S * 0.075, c, c + Math.PI * 1.5 * Math.min(1, boost)); g.lineWidth = S * 0.02; g.strokeStyle = "#F2B33D"; g.stroke(); } else if (tow > 0.05) { g.beginPath(); g.arc(R, R, r - S * 0.075, c, c + Math.PI * 1.5 * Math.min(1, tow)); g.lineWidth = S * 0.016; g.strokeStyle = "rgba(185,211,238,.8)"; g.stroke(); }
        g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = boost > 0.02 ? "#FFD98A" : "#FFF8E8"; g.font = "800 " + Math.round(S * 0.335) + "px 'Bricolage Grotesque','Instrument Sans',sans-serif"; g.fillText(NUM[mph], R, R + S * 0.105); g.fillStyle = "#C6D6EC"; g.font = "600 " + Math.max(12, Math.round(S * 0.098)) + "px 'Instrument Sans',sans-serif"; g.fillText(tow > 0.05 && boost <= 0.02 ? "tow" : "mph", R, R + S * 0.25);
    }
    const NUM = Array.from({ length: 200 }, (_, i) => String(i));
    function size() { D = Math.min(2, window.devicePixelRatio || 1); const r = dial.clientWidth || 132; S = r; dial.width = dial.height = Math.round(r * D); key = -1; mini.size(map.clientWidth || 180); }

    /** The number of parts, and the last one, tell whether the short words changed. */
    const partsOf = (l) => { let s = ""; for (let i = Math.max(0, l.length - 3); i < l.length; i++) s += (s ? "  +  " : "") + (typeof l[i] === "string" ? l[i] : l[i].t || l[i].what || ""); return s; };
    function drawRace(h) {
        if (h.of > 1) { if (h.place !== wasPlace || h.of !== wasOf) { const up = wasPlace > 0 && h.place < wasPlace && h.phase === "go"; wasPlace = h.place; wasOf = h.of; wPlace(NUM[h.place] || ""); wNth(nth(h.place)); wOf("of " + h.of); if (up) pop(bPlace.parentNode); } } else if (wasOf !== 1) { wasOf = 1; wasPlace = -1; wPlace(""); wNth(""); wOf("Time trial"); }
        const l = h.final && h.laps > 1 ? "Final lap" : "Lap " + Math.max(1, Math.min(h.lap || 1, h.laps)) + " of " + h.laps; if (l !== wasLap) { wasLap = l; wLap(l); } on.final(h.final && h.laps > 1);
        const k = Math.floor((h.time || 0) * 10); if (k !== wasTenth) { wasTenth = k; wT(clock(k / 10, 1)); } const d = h.delta == null ? null : Math.round(h.delta * 10) / 10; if (d !== wasDelta) { wasDelta = d; if (d == null) wD(""); else { wD(d <= 0 ? Math.abs(d).toFixed(1) + " ahead" : d.toFixed(1) + " behind"); } on.ahead(d != null && d <= 0); on.behind(d != null && d > 0); }
    }
    /** What is in hand, and how much is left of what is working. */
    function drawItem(h) {
        const q = h.item, w = h.using, id = q ? q.id : w ? w.id : ""; on.item(!!id); if (!id) { wasItem = ""; return; } const k = id + (q ? q.n : "") + (w ? w.id : ""), kin = ITEMS[id];
        if (k !== wasItem) { const fresh = q && !wasItem.startsWith(id); if (!wasItem.startsWith(id)) iPic.replaceChildren(icon(id)); wasItem = k; wIB(kin.t); wIS(q ? (q.n > 1 ? q.n + " left" : kin.n > 1 ? "Last one" : "Ready") : "Working"); on.hand(!!q); iBar.parentNode.classList.toggle("no", !w); if (fresh) pop(iPic); } if (w) { const u = Math.round(w.u * 60); if (u !== wasUp) { wasUp = u; iBar.style.transform = "scaleX(" + u / 60 + ")"; } }
    }
    function drawDoing(q) {
        const id = q.id || q.t; if (id !== wasDone) { wasDone = id; wasGoal = q.goal; wDT(q.t || ""); } else if (q.goal !== wasGoal) { wasGoal = q.goal; if (q.kind === "bowl" && q.goal) talk.hear({ t: q.goal, p: 3, ms: 3600, key: "doing" }, prev); } if (q.of != null && q.of > 0) { wDN(NUM[clamp(q.now | 0, 0, 199)]); wDG(q.id === "match" ? (/ to \d+$/.test(q.goal) ? q.goal.slice(q.goal.indexOf("to")) : "to 0") : q.unit === "left" ? "left" : "of " + q.of); } else { wDN(q.now == null ? "" : q.unit === "m" ? far(q.now) : q.unit === "mph" ? NUM[clamp(Math.round(q.now), 0, 199)] : many(q.now)); wDG(q.unit === "mph" || q.unit === "goals" ? (q.now === 1 && q.unit === "goals" ? "goal" : q.unit) : ""); }
        if (q.left != null) { const s = Math.max(0, Math.ceil(q.left)); wDL(s > 59 ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : s + " s"); on.hurry(s <= 5); } else if (q.time != null) { wDL(clock(Math.floor(q.time * 10) / 10, 1)); on.hurry(false); } else { wDL(""); on.hurry(false); }
        const b = q.of ? Math.round(clamp(q.now / q.of, 0, 1) * 100) : -1; if (b !== wasBar) { wasBar = b; dBar.style.transform = "scaleX(" + Math.max(0, b) / 100 + ")"; dBar.parentNode.classList.toggle("no", b < 0); }
    }
    function drawChain(c, now) {
        if (c && c.on) { on.chain(true); on.bank(false); on.gone(false); bankAt = -1e9; const p = Math.round(c.points); if (p !== wasPts) { wasPts = p; wCP(many(p)); } if (c.x !== wasX) { wasX = c.x; wCX(c.x > 1 ? "×" + c.x : ""); if (c.x > 1) pop(cX); } const l = c.parts || [], q = l.length ? l[l.length - 1] : ""; if (l.length !== partsN || q !== partsL) { partsN = l.length; partsL = q; wCW(partsOf(l)); } const f = Math.round(clamp(c.left, 0, 1) * 60); if (f !== wasLeft) { wasLeft = f; cBar.style.transform = "scaleX(" + f / 60 + ")"; } } else on.chain(now - bankAt < 1500);
    }
    function drawNear(h) {
        const q = h.doing ? null : h.near, id = q ? q.id : ""; if (id !== nearIs) { nearIs = id; if (q) { wNT(q.t || ""); const b = q.best != null && q.best !== "" ? "best " + (typeof q.best === "number" ? score(q.best, q.unit || (q.kind === "jump" ? "m" : "")) : q.best) : ""; wND([typeof q.d === "string" ? q.d : "", b].filter(Boolean).join(", ")); } on.go(!!q && canGo(q)); } return !!q;
    }
    /** Jumps start by themselves: only what waits for a key says so. */
    const canGo = (q) => (q.go != null ? !!q.go : q.kind !== "jump" && q.kind !== "speed" && q.kind !== "bend" && q.kind !== "panel" && q.kind !== "drop");
    function drawHint(id) { if (id === hintIs) return; hintIs = id; on.hint(!!id); if (!id) return; const [ks, w] = HINTS[id][touch ? 1 : 0]; hint.replaceChildren(...(ks ? [box("", ...ks.map((k) => el("kbd", null, k)))] : []), el("span", null, w)); }
    function drawSay(now) {
        const m = talk.tick(now); if (m === saidIs && !talk.fresh) return; saidIs = m; on.say(!!m); if (!m) return; wST(m.t); wSD(m.d || ""); const [k, v] = (m.mark || "").split(" "); sM.className = "kt-mark" + (k === "medal" ? " " + v : ""); if (k === "stars") sM.replaceChildren(...[1, 2, 3].map((n) => { const s = icon("star"); s.classList.toggle("on", n <= +v); return s; })); else if (k) sM.replaceChildren(icon(k)); else sM.replaceChildren(); if (!o.calm) say.animate([{ opacity: 0, transform: "translate(-50%,-10px)" }, { opacity: 1, transform: "translate(-50%,0)" }], { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    return {
        root, mini, talk,
        set(h, now) {
            if (dead) return; const roam = h.mode === "roam" || !h.mode; if (h.mode !== kind) { kind = h.mode; root.dataset.mode = roam ? "roam" : "race"; }
            const mph = clamp(Math.round(Math.abs(h.speed || 0) * MPH), 0, 199), tier = h.tier | 0, ch = Math.round(clamp(h.charge || 0, 0, 1) * 30), bo = Math.round(clamp(h.boost || 0, 0, 1) * 30), to = Math.round(clamp(h.tow || 0, 0, 1) * 12), k = mph + 200 * (tier + 4 * (ch + 31 * (bo + 31 * to))); if (k !== key) { key = k; drawDial(mph, tier, ch / 30, bo / 30, to / 12); } mini.draw(h, now);
            on.race(!roam); on.time(!roam && h.phase !== "grid"); if (roam) on.item(false); if (!roam) { drawRace(h); drawItem(h); on.doing(false); on.chain(false); on.near(false); nearIs = ""; }
            else { on.doing(!!h.doing); if (h.doing) drawDoing(h.doing); drawChain(h.chain, now); const n = drawNear(h); if (hints.left.length) { drove += clamp(now - prev, 0, 100); const id = hints.tick(h, drove, lastEv), show = n && id !== "boost" ? "" : id; drawHint(show); on.near(n && !show); } else { drawHint(""); on.near(n); } } if (!roam) drawHint("");
            if (begun) { const m = wordsFor(begun, h); begun = null; if (m) talk.hear(m, now); }   // its words come with this picture, not with the event
            lastEv = null; prev = now; talk.hold(roam ? null : h.missed ? MISSED : h.wrong ? WRONG : null); if (now >= quietTo) drawSay(now); else if (saidIs) { saidIs = null; on.say(false); }   // 3, 2, 1, Go stands alone: what there is to say waits for it
        },
        hear(list, h, now) {
            lastEv = list; let lapSaid = null; for (const e of list) {
                if (e.t === "count") { if (!e.soft) { talk.clear(); quietTo = now + (e.n > 0 ? 1100 : 850); } clearTimeout(countT); count.textContent = e.n > 0 ? String(e.n) : "Go"; count.className = "kt-count on" + (e.n > 0 ? "" : " go") + (e.soft ? " soft" : ""); if (!o.calm) count.animate([{ opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, offset: 0.25 }, { opacity: 1, scale: 1 }], { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" }); countT = setTimeout(() => { count.className = "kt-count"; }, e.n > 0 ? 1100 : 800); continue; }
                if (e.t === "bank") { if (e.points > 0) { wasPts = -1; partsN = -1; wCP("+" + many(e.points)); wCX(""); wasX = -1; wCW("Banked"); on.bank(true); bankAt = now; } continue; }
                if (e.t === "begin") { begun = e; continue; } const m = wordsFor(e, h, touch); if (!m) continue; if (e.t === "lap") lapSaid = m; if (e.t === "final" && lapSaid) { m.d = lapSaid.t.replace("  ", ": ") + (lapSaid.d ? ", your best" : ""); m.ms = 2800; talk.hear({ ...m, key: "lap" }, now); continue; } talk.hear(m, now);
            }
        },
        say(m, now = performance.now()) { talk.hear(m, now); },
        /** A new drive. */
        start(road) { quietTo = 0; talk.clear(); saidIs = begun = null; on.say(false); mini.show(road || ""); count.className = "kt-count"; wasPlace = wasOf = -1; wasLap = ""; wasTenth = -1; wasDelta = NaN; wasDone = ""; nearIs = ""; on.near(false); bankAt = -1e9; on.chain(false); on.item(false); wasItem = ""; on.doing(false); hints.rest(drove - 5200); },
        size, trail(c) { stage[2] = c; key = -1; }, touch(yes) { touch = yes; nK.textContent = yes ? "Tap" : "Enter"; hintIs = "?"; near.tabIndex = -1; }, get near() { return nearIs; },
        end() { dead = true; clearTimeout(countT); mini.end(); root.remove(); },
    };
}
const MISSED = { t: "Go back to where you left the road", d: "That much of a shortcut doesn't count", key: "missed", mark: "turn" }; const WRONG = { t: "Wrong way", d: "Turn around", key: "wrong", mark: "turn" };

/* ---------- touch: steer with the left thumb, drift and brake with the right. The gas is always on ---------- */
export function makeTouch(o) {
    const root = el("div", "kt-touch"), zone = el("div", "kt-pad"), base = el("i", "kt-base"), knob = el("i", "kt-knob"), hold = (cls, words, k) => { const b = el("button", "kt-hold " + cls); b.type = "button"; b.tabIndex = -1; b.setAttribute("aria-label", words); b.append(el("b", null, words)); const set = (v) => { if (v === is[k]) return; is[k] = v; b.classList.toggle("on", !!v); send(); }; b.addEventListener("pointerdown", (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } set(k === "brake" ? 1 : true); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, () => set(k === "brake" ? 0 : false)); b.addEventListener("contextmenu", (e) => e.preventDefault()); return b; };
    const is = { steer: 0, gas: 0, brake: 0, drift: false }; let shown = false, finger = null, x0 = 0, reach = 52; root.setAttribute("aria-hidden", "true");
    const send = () => { is.gas = shown && !is.brake ? 1 : 0; o.send(is); }, brake = hold("brake", "Brake", "brake"), drift = hold("drift", "Drift", "drift"); base.append(knob, el("b", null, "Steer")); zone.append(base); root.append(zone, brake, drift);
    const move = (x) => { const d = clamp((x - x0) / reach, -1, 1); if (Math.abs(x - x0) > reach) x0 = x - Math.sign(x - x0) * reach;   // the pad follows a thumb that goes too far, so turning back answers at once
        const s = Math.abs(d) < 0.08 ? 0 : -d; knob.style.transform = "translateX(" + Math.round(d * reach) + "px)"; if (Math.abs(s - is.steer) > 0.015 || (!s && is.steer)) { is.steer = s; send(); } };
    zone.addEventListener("pointerdown", (e) => { if (finger != null) return; e.preventDefault(); finger = e.pointerId; try { zone.setPointerCapture(finger); } catch { /* fine */ } const b = zone.getBoundingClientRect(), w = base.offsetWidth / 2, h = base.offsetHeight / 2; reach = Math.max(36, w * 0.62); x0 = e.clientX; base.style.left = clamp(e.clientX - b.left, w, b.width - w) + "px"; base.style.top = clamp(e.clientY - b.top, h, b.height - h) + "px"; base.classList.add("on"); move(x0); });
    zone.addEventListener("pointermove", (e) => { if (e.pointerId === finger) move(e.clientX); }); const up = (e) => { if (e.pointerId !== finger) return; finger = null; base.classList.remove("on"); base.style.left = base.style.top = ""; knob.style.transform = ""; is.steer = 0; send(); }; for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) zone.addEventListener(n, up);
    return { root, on(yes) { shown = !!yes; root.classList.toggle("on", shown); if (!shown) { is.steer = is.brake = 0; is.drift = false; } send(); }, again: send, get shown() { return shown; } };
}
