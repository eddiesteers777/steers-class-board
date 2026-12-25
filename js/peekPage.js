/* ==========================================
   Anchor Board — the Student view frame (peek.html, Dec 14).
   Shows a student page at a Chromebook's or a phone's size, scaled to fit, with nothing of its own read from the
   database. The page inside does the reading (see js/peek.js):
     peek.html?a=CODE          the assignment's student page as a practice run (do.html?peek=1): nothing is saved
     peek.html?g=CODE&u=ID     one student's Vault Raid screen, live, read only (play.html?watch=ID)
     peek.html?n=CODE&u=ID     one student's Live notes screen, live, read only (follow.html?watch=ID)
     peek.html?h=1&gw=8.16&games=pace,chess&goal=15[&open=1]   the same, with a teacher's game work on (gamework.html, Dec 25)
     peek.html?h=1             the Student hub as a made-up student (hub.html?demo&preview, Dec 17): everything opens, nothing
                               is saved; "Hours" shows it open, after school, or on a day with no school
========================================== */
import { KIDS_KEY } from "./peekOpen.js?v=1";

const $ = (id) => document.getElementById(id);
const qs = new URLSearchParams(location.search);
const SIZES = { cb: [1366, 768], ph: [390, 844] };   // a common Chromebook screen; a common phone
const code6 = (v) => (/^[0-9]{6}$/.test(v || "") ? v : "");
const kind = qs.get("h") === "1" ? "h" : code6(qs.get("a")) ? "a" : code6(qs.get("g")) ? "g" : code6(qs.get("n")) ? "n" : "";
const code = kind && kind !== "h" ? qs.get(kind) : "";
/* game work to show: the standard, its games, how many right, and whether everything else is open */
const gw = kind === "h" && /^[A-Za-z0-9. ]{2,14}$/.test(qs.get("gw") || "") && /^[a-z]{2,10}(,[a-z]{2,10}){0,30}$/.test(qs.get("games") || "") ? "&gamework=" + encodeURIComponent(qs.get("gw")) + "&games=" + qs.get("games") + "&goal=" + (parseInt(qs.get("goal"), 10) || 15) + (qs.get("open") === "1" ? "&open" : "") : "";
let hrs = "";   // the hub preview: "" open, "closed" after school, "noschool" a day off
let who = /^[A-Za-z0-9_-]{6,128}$/.test(qs.get("u") || "") ? qs.get("u") : "";
let size = "cb"; try { size = localStorage.getItem("anchorboard-peek-size") === "ph" ? "ph" : "cb"; } catch (e) { /* ok */ }

/* The students in the room, handed over by the Remote for a moment (js/peekOpen.js): kept in this tab only. */
let kids = [];
try {
    const raw = localStorage.getItem(KIDS_KEY); localStorage.removeItem(KIDS_KEY);
    if (raw) sessionStorage.setItem(KIDS_KEY, raw);
    const o = JSON.parse(sessionStorage.getItem(KIDS_KEY) || "null");
    if (o && o.code === code && Array.isArray(o.k)) kids = o.k.filter((x) => x && x.id && x.nm);
} catch (e) { kids = []; }
const nameOf = (id) => (kids.find((x) => x.id === id) || {}).nm || "";

function src() {
    if (kind === "h") return "hub.html?demo&preview" + (gw ? "&seen" + gw : "") + (hrs ? "&" + hrs : "");
    if (kind === "a") return "do.html?c=" + code + "&peek=1";
    if (kind === "g") return "play.html?code=" + code + "&watch=" + encodeURIComponent(who);
    if (kind === "n") return "follow.html?code=" + code + "&watch=" + encodeURIComponent(who);
    return "";
}
function words() {
    if (gw) return ["Game work · teacher preview", "A made-up student with the game work you picked. Play the games and watch the count. <b>Nothing is saved.</b>"];
    if (kind === "h") return ["Student hub · teacher preview", "A made-up student, so you can open everything: the Arcade, the Store, Make it yours. <b>Nothing is saved</b> and the school-hours lock is skipped. Pick Hours to see what students see when it's locked."];
    const what = kind === "a" ? "Assignment " + code : kind === "g" ? "Vault Raid " + code : "Live notes " + code;
    if (kind === "a") return [what + " · practice run", "It opens as you, with no code or name to pick, so you can click through every question. <b>Nothing is saved</b>: no entry, no work, no score, and you won't show up on the Students list or the heat map."];
    const nm = nameOf(who);
    return [what + (nm ? " · " + nm + "'s screen" : ""), "<b>Read only.</b> This is " + (nm ? nm + "'s" : "this student's") + " screen as it changes. Taps do nothing here, and nothing is saved. Their pen strokes stay on their Chromebook, so the work pad shows blank."];
}
function load() {
    const f = $("pkFrame"), s = src();
    if (!s || (kind !== "a" && kind !== "h" && !who)) { $("pkWhat").textContent = "Nothing to show"; $("pkNote").textContent = "Open Student view from an assignment, or from a student in Vault Raid or Live notes on the Remote."; f.removeAttribute("src"); return; }
    f.src = s; $("pkFull").href = s;
    const [a, b] = words(); $("pkWhat").textContent = a; $("pkNote").innerHTML = b;
    document.title = "Student view · " + a + " | Anchor Board";
}
function fit() {
    const dev = $("pkDev"), f = $("pkFrame"), st = $("pkStage"), [w, h] = SIZES[size], pad = size === "ph" ? 28 : 24;
    dev.className = "pkdev " + size; f.style.width = w + "px"; f.style.height = h + "px";
    const k = Math.min(1, (st.clientWidth - 32) / (w + pad), (st.clientHeight - 32) / (h + pad));
    dev.style.transform = "translate(-50%, -50%) scale(" + Math.max(0.2, k).toFixed(3) + ")";
    document.querySelectorAll(".pkseg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.size === size)));
}
document.querySelectorAll(".pkseg button").forEach((b) => b.addEventListener("click", () => { size = b.dataset.size; try { localStorage.setItem("anchorboard-peek-size", size); } catch (e) { /* ok */ } fit(); }));
$("pkReload").addEventListener("click", load);
if (kind !== "a" && kids.length) {
    const sel = $("pkWho"); $("pkWhoBox").hidden = false;
    if (who && !nameOf(who)) kids.unshift({ id: who, nm: "This student" });
    kids.forEach((x) => { const o = document.createElement("option"); o.value = x.id; o.textContent = x.nm; sel.append(o); });
    sel.value = who || kids[0].id; who = sel.value;
    sel.addEventListener("change", () => { who = sel.value; try { history.replaceState(null, "", "peek.html?" + kind + "=" + code + "&u=" + encodeURIComponent(who)); } catch (e) { /* ok */ } load(); });
}
if (kind === "h") {
    $("pkHrsBox").hidden = false;
    $("pkHrs").addEventListener("change", (e) => { hrs = /^(closed|noschool)$/.test(e.target.value) ? e.target.value : ""; load(); });
}
if (kind === "a" || kind === "h") $("pkReload").textContent = "Start over";
else { $("pkReload").textContent = "Refresh"; $("pkReload").title = "Load their screen again"; }
addEventListener("resize", fit);
fit(); load();
