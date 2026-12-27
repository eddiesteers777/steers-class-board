/* ==========================================
   Anchor Board — the teacher's harbor map (harbor.html, from the Student hub card on the Remote; Dec 27 2026, QUEUE 414). Eddie: "something that shows the full map to me and students".
   The students' own map (js/harborMap.js) as the class picked sees it, closed places under fog. A teacher can open any place and look round in it: that is the hub's preview, a made-up student in a new tab, and nothing saves.
   Beside it, the same doors and the same "Where they can walk" as the Remote's card (js/hubRemote.js), one class at a time: read and saved through the hub server (functions-hub ops tHub, tDoors), so the two always agree.
   Only a class with Quick travel or the Whole town has the map; the page says so for one that hasn't. ?demo: made-up classes, nothing read or saved.
========================================== */
import { makeMap, mapCss } from "./harborMap.js?v=1";
import { KEYS, shutOf } from "./harborMapCore.js?v=1";
import { blueprintFor } from "./readiness.js?v=1";
import { sharedPeriod, saveSharedPeriod } from "./studentsNav.js?v=8";

const $ = (id) => document.getElementById(id), Qs = new URLSearchParams(location.search), DEMO = Qs.has("demo"), EVERY = 30e3;
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null && k !== "")); return e; };
const btn = (cls, k, fn, ...kids) => { const b = el("button", cls, ...kids); b.type = "button"; b.dataset.k = k; b.onclick = fn; return b; };
const WALK = [["", "Hub page", "They tap a game and play it, with no 3D and no map."], ["go", "Quick travel", "They tap a place on the map and land in it. Only that place loads."], ["all", "Whole town", "They walk everywhere, and the map is on the table in the main lobby. It is the most for a Chromebook to run."]], ONE = { arc: "the Arcade", pk: "Harbor Park", fr: "the fair" };
const day = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

/** Made-up classes with the hub server's rules for these two ops, near enough to try the page. */
function sample() {
    const S = {}, D = (o) => Object.assign({ arc: true, mp: true, wd: true, pk: true, fr: false }, o); S["1st"] = { d: D(), ar: "all" }; S["2nd"] = { d: D({ arc: false }), ar: "all" }; S["4th"] = { d: D(), ar: "" }; S["5th"] = { d: D({ fr: true }), ar: "go" }; S["6th"] = { d: D(), ar: "pk" };
    return { PER: [["1st", "8th"], ["2nd", "8th"], ["4th", "8th"], ["5th", "7th"], ["6th", "8th-acc"]], async call(q) { await new Promise((ok) => setTimeout(ok, 120)); const s = S[q.per]; if (q.op === "tDoors") { if (typeof q.ar === "string") s.ar = q.ar; for (const [, k] of KEYS) if (typeof q[k] === "boolean") s.d[k] = q[k]; } return { d: Object.assign({}, s.d), ar: s.ar, link: true }; } };
}

export async function mountHarbor(opts = {}) {
    const demo = DEMO ? sample() : null, PER = opts.periods || (demo ? demo.PER : (await import("../data/weeks.js?v=64")).PERIODS), CLS = Object.fromEntries(PER), D = new Map(), want = Qs.get("per"), has = (p) => PER.some((x) => x[0] === p);
    const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; }, words = (e) => { const c = String((e && e.code) || "").replace(/^functions\//, ""); return ["not-found", "internal", "unavailable", "deadline-exceeded", ""].includes(c) ? "Couldn't reach the student hub. Try again in a minute." : (e && e.message) || "Something went wrong."; };
    let per = has(want) ? want : has(sharedPeriod("")) ? sharedPeriod("") : PER[0][0], map = null, timer = 0;
    if (!demo) { const user = await (await import("./boardStore.js?v=63")).ready(); if (!user) { location.replace("login.html"); return; } }
    let call = opts.call || (demo && demo.call); if (!call) { const [{ app }, { getFunctions, httpsCallable }] = await Promise.all([import("./firebase.js"), import("https://www.gstatic.com/firebasejs/12.1.0/firebase-functions.js")]), fn = httpsCallable(getFunctions(app, "us-central1"), "hub", { timeout: 30000 }); call = async (q) => (await fn(q)).data; }
    const of = (p = per) => { let d = D.get(p); if (!d) D.set(p, (d = { r: null, err: "", busy: false, sv: 0 })); return d; }, area = (r) => (typeof r.ar === "string" ? r.ar : "all"), path = () => !!blueprintFor(CLS[per]);
    /** Has this door a switch right now? The park's and the fair's are for a class that goes there, and wait for the Arcade's. */
    const can = (key) => { const r = of().r, k = KEYS.find((x) => x[0] === key); if (!r || !k || ONE[area(r)] || (key === "path" && !path())) return false; return key !== "park" && key !== "fair" ? true : !!r.d.arc && !!area(r) && (key === "park" || typeof r.d.fr === "boolean"); };
    const open = (r, k) => (k === "pk" ? r.d.pk !== false : r.d[k] === true);

    async function load(p) {
        const d = of(p); if (d.busy || d.loading) return; d.loading = true; const sv = d.sv; try { const r = await call({ op: "tHub", per: p, cls: CLS[p], date: day(), who: false }); if (!d.busy && d.sv === sv) { d.r = r; d.err = ""; } if (p === per) status(demo ? "Sample classes" : "Live", "ok"); } catch (e) { if (!d.r) d.err = words(e); if (p === per) status("Not connected", "bad"); } d.loading = false; if (p === per) draw();
    }
    /** Saved as it is tapped, and put back if it didn't go through. */
    async function save(q, guess) {
        const p = per, d = of(p); if (!d.r || d.busy) return; const was = d.r; d.busy = true; d.sv++; d.err = ""; d.r = Object.assign({}, was, guess); draw();
        try { const r = await call(Object.assign({ op: "tDoors", per: p }, q)); if (r && r.d) d.r = Object.assign({}, d.r, { d: r.d, ...(typeof r.ar === "string" && { ar: r.ar }) }); } catch (e) { d.r = was; d.err = "That didn't save. " + words(e); } d.busy = false; if (p === per) draw();
    }
    const flip = (key) => { const r = of().r, k = KEYS.find((x) => x[0] === key)[1]; if (!can(key)) return; const on = !open(r, k); save({ [k]: on }, { d: Object.assign({}, r.d, { [k]: on }) }); }, walk = (ar) => { if (area(of().r) !== ar) save({ ar }, { ar }); };
    const visit = (id, spot) => window.open("hub.html?demo&preview&seen&fair&area=town" + (id === "lobby" ? "" : "&at=" + id + (spot ? ":" + spot : "")), "_blank", "noopener");

    function draw() {
        const d = of(), r = d.r, held = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : "", side = $("side"), S = [];
        $("pers").replaceChildren(...PER.map(([p]) => { const b = btn("", "p" + p, () => { per = p; saveSharedPeriod(p); draw(); load(p); }, p); b.setAttribute("aria-pressed", String(p === per)); b.setAttribute("aria-label", p + " period"); return b; }));
        if (d.err) { const e = el("p", "hv-bad", d.err); e.setAttribute("role", "alert"); S.push(e); }
        if (!r) S.push(d.err ? btn("btn", "again", () => { d.err = ""; draw(); load(per); }, "Try again") : el("p", "hv-say", "Loading\u2026"));
        else {
            const ar = area(r), g = el("div", "hv-walk"), now = WALK.find((w) => w[0] === ar); g.setAttribute("role", "group"); g.setAttribute("aria-label", "Where " + per + " period can walk"); WALK.forEach(([k, t]) => { const b = btn("", "w" + k, () => walk(k), t); b.setAttribute("aria-pressed", String(k === ar)); b.disabled = d.busy; g.append(b); });
            S.push(el("h2", "", "Where they can walk"), g, el("p", "hv-say", now ? now[2] : "Right now they have " + ONE[ar] + " only, picked on the Remote. They don't see the map."));
            if (!ONE[ar]) { S.push(el("h2", "", "Open or closed")); for (const [key, k, t, more] of KEYS) {
                if ((key === "path" && !path()) || (!ar && (key === "park" || key === "fair")) || (key === "fair" && typeof r.d.fr !== "boolean")) continue; const need = (key === "park" || key === "fair") && !r.d.arc, on = open(r, k) && !need, sw = btn("cdSw", "d" + k, () => flip(key), el("i")); sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(on)); sw.setAttribute("aria-label", t + " for " + per + " period"); sw.disabled = d.busy || need;
                S.push(el("div", "hv-row", el("span", "", el("b", "", t), el("small", "", need ? "Closed with the Arcade" : on ? "Open" : "Closed", more && !need ? ". " + more + "." : "")), sw));
            } S.push(el("p", "hv-say", "My work is always open. A closed place takes everyone out within about half a minute, and what they finished is kept.")); }
            if (r.link === false) S.push(el("p", "hv-say", "This period doesn't have its student link yet. Make it on Students, Codes."));
        }
        side.replaceChildren(...S); if (held) { const b = [...document.querySelectorAll("#pers button, #side button")].find((x) => x.dataset.k === held); if (b && !b.disabled && b !== document.activeElement && document.activeElement === document.body) b.focus({ preventScroll: true }); }
        if (map) map.sync();
    }
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") load(per); }); const beat = () => { clearTimeout(timer); timer = setTimeout(() => { if (document.visibilityState === "visible") load(per); beat(); }, opts.every || EVERY); }; beat();
    draw(); load(per); await mapCss();
    map = makeMap({ host: $("map"), go: visit, now: () => { const r = of().r; return { here: "", path: path(), gs: [], shut: r ? shutOf(r.d, area(r)) : {} }; }, teacher: { per: () => per + " period", flip, can } });
}
