/* ==========================================
   Anchor Board — the student game's modes: pictures both screens use (Dec 21, 2026).
   The board (js/modeStage.js) and the students' page (js/modePlay.js) draw the same island map from here, and both get
   css/modes.css. The pictures are art/modes/*.webp, rendered ahead of time (tools/raidart/modes), so a device only moves
   finished pictures.
========================================== */
import { W, H, ISLES, LANDS, HARBORS, LANES } from "./islandMap.js?v=1";
import { TEAM_COLORS } from "./modeCore.js?v=1";

if (typeof document !== "undefined" && !document.getElementById("modesCss")) { const l = document.createElement("link"); l.id = "modesCss"; l.rel = "stylesheet"; l.href = new URL("../css/modes.css?v=1", import.meta.url).href; document.head.append(l); }
const BASE = new URL("../art/", import.meta.url).href;
/** Pictures that were made for Vault Raid live in art/raid, the modes' own in art/modes. */
const RAID = new Set(["coin", "crown", "chest-closed", "chest-open", "chest-ajar", "glass", "prop", "fish", "kelp", "podium"]);
export const src = (n) => BASE + (RAID.has(n) || n.startsWith("sub-") ? "raid/" : "modes/") + n + ".webp";
export function img(cls, n) { const i = new Image(); i.className = cls; i.alt = ""; i.draggable = false; i.decoding = "async"; i.src = src(n); return i; }
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const NS = "http://www.w3.org/2000/svg";
export const sv = (tag, at, text) => { const e = document.createElementNS(NS, tag); Object.entries(at || {}).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };
export const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Move something (Web Animations), unless the device asks for less motion. */
export const move = (e, frames, o) => (e && e.animate && !calm() ? e.animate(frames, o) : null);

/**
 * The island map. teams: [[icon, name], …]. onTap(land) makes the lands buttons (a student's own device).
 * Returns { el, update(map, opts), flash(land, team), at(land) }: update changes colors and numbers in place, so nothing
 * restarts when a battle ends. opts: { sel, can: [lands to light up], mine: team }.
 */
export function islandMap(teams, onTap) {
    const box = el("div", "imap"), s = sv("svg", { viewBox: "0 0 " + W + " " + H, class: "imsvg", role: "group", "aria-label": "Island map" });
    const top = sv("svg", { viewBox: "0 0 " + W + " " + H, class: "imtop", "aria-hidden": "true" });
    const lanes = sv("g", { class: "imlanes" }), lands = sv("g"), marks = sv("g"), fx = sv("g"), homes = sv("g");
    LANES.forEach((d) => lanes.append(sv("path", { d })));
    const L = LANDS.map((l, i) => {
        const p = sv("path", { d: l.d, class: "imland" }); p.dataset.i = i;
        if (onTap) { p.setAttribute("tabindex", "0"); p.setAttribute("role", "button"); p.addEventListener("click", () => onTap(i)); p.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTap(i); } }); }
        lands.append(p);
        const g = sv("g", { class: "immark", transform: "translate(" + l.x + " " + l.y + ")" }), r = sv("rect", { x: -25, y: -14, width: 50, height: 28, rx: 14 }), ic = sv("text", { x: -10, y: 6, class: "imic" }), n = sv("text", { x: 11, y: 7, class: "imn" });
        const inn = sv("g"); inn.append(r, ic, n); g.append(inn); marks.append(g); return { p, g, inn, r, ic, n, o: null, v: null };
    });
    // An island's name sits under it; a team that holds all of it puts its color and a crown there.
    const names = ISLES.map((q, g) => {
        const ls = LANDS.filter((l) => l.g === g), xs = ls.flatMap((l) => l.d.match(/-?[\d.]+ -?[\d.]+/g).map((p) => p.split(" ").map(Number))), x = (Math.min(...xs.map((p) => p[0])) + Math.max(...xs.map((p) => p[0]))) / 2, y = Math.max(...xs.map((p) => p[1])) + 25;
        const t = sv("text", { x, y, class: "imname" }, q.nm); marks.append(t); return t;
    });
    const H8 = HARBORS.map((h, t) => {
        const g = sv("g", { class: "imhome" }); h.l.forEach((d) => g.append(sv("path", { d })));
        g.append(sv("circle", { cx: h.x, cy: h.y, r: 25, fill: TEAM_COLORS[t] }), sv("text", { x: h.x, y: h.y + 9, class: "imhic" }, teams[t][0])); homes.append(g); return g;
    });
    s.append(lanes, lands); top.append(homes, marks, fx); box.append(img("imbase", "isles"), s, img("imdeco", "isles-deco"), top);
    let first = true;
    function flash(i, t) {
        const l = LANDS[i], c = TEAM_COLORS[t] || "#fff"; if (calm()) return;
        const w = sv("path", { d: l.d, fill: "#fff" }), r = sv("circle", { cx: l.x, cy: l.y, r: 20, fill: "none", stroke: c, "stroke-width": 9 }); fx.append(w, r);
        w.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 900, easing: "ease-out" }).onfinish = () => w.remove();
        r.animate([{ r: 12, opacity: 1 }, { r: 80, opacity: 0 }], { duration: 1000, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => r.remove();
        L[i].inn.animate([{ transform: "scale(1)" }, { transform: "scale(1.7)" }, { transform: "scale(1)" }], { duration: 700, easing: "ease-out" });
    }
    function update(m, o = {}) {
        const can = new Set(o.can || []);
        L.forEach((x, i) => {
            const t = m.o[i], v = m.n[i];
            if (x.o !== t) {
                x.p.style.fill = t < 0 ? "" : TEAM_COLORS[t]; x.p.classList.toggle("wild", t < 0); x.r.style.fill = t < 0 ? "" : TEAM_COLORS[t]; x.g.classList.toggle("wild", t < 0);
                x.ic.textContent = t < 0 ? "" : teams[t][0]; x.n.setAttribute("x", t < 0 ? 0 : 11); if (!first && t >= 0) flash(i, t); x.o = t;
            }
            if (x.v !== v) { x.n.textContent = v; if (!first && x.v != null && v > x.v && x.o === t && !calm()) x.inn.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 420 }); x.v = v; }
            x.p.classList.toggle("can", can.has(i)); x.p.classList.toggle("sel", o.sel === i); x.g.classList.toggle("sel", o.sel === i); x.g.classList.toggle("off", !!o.can && !can.has(i) && o.sel !== i && t !== o.mine);
            if (onTap) x.p.setAttribute("aria-label", LANDS[i].nm + ", " + (t < 0 ? "wild" : t === o.mine ? "your team's" : "held by the " + teams[t][1]) + ", " + v + (v === 1 ? " troop" : " troops") + (can.has(i) ? ", you can attack it" : ""));
        });
        ISLES.forEach((q, g) => { const ow = LANDS.map((l, i) => (l.g === g ? m.o[i] : null)).filter((v) => v != null), t = ow[0] >= 0 && ow.every((v) => v === ow[0]) ? ow[0] : -1; names[g].textContent = (t >= 0 ? "👑 " : "") + q.nm; names[g].classList.toggle("whole", t >= 0); names[g].style.fill = ""; });
        H8.forEach((g, t) => { g.style.display = t < m.tn ? "" : "none"; g.classList.toggle("mine", o.mine === t); });
        if (o.sel != null && L[o.sel] && lands.lastChild !== L[o.sel].p) lands.append(L[o.sel].p);   // its outline goes over its neighbors'
        first = false;
    }
    return { el: box, update, flash, at: (i) => LANDS[i] };
}
