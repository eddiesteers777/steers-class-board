/* ==========================================
   Anchor Board — Hush Hollow (Eddie, 2026-12-17: replaces the Voice level panel's sound meter).
   A woodland hollow at dusk. While the room stays quiet, its animals come out one at a time:
   hedgehog, bunny, owl, frog, squirrel, raccoon, turtle, mole. If the room gets too loud for
   long enough, every animal hides and they start over. Fireflies fill in as the quiet goes on.
   How quiet is quiet: the class's voice level (S.tools.work, Silent to Group work) and the mic's
   Sensitivity. How fast they come out: "Come out every" (this device only).
   The microphone is js/roomSense.js: it listens on this device only. No sound is recorded or sent,
   and nothing here is saved to the database (the pace and today's best quiet stay in localStorage).
   Original art and names, drawn here in SVG.
========================================== */
import { micState, micStart, micStop, setVoice, onMicFrame, VOICE_LIMIT } from "./roomSense.js?v=2";

const LS = (k, d) => { try { const v = localStorage.getItem("anchorboard-" + k); return v == null ? d : v; } catch (e) { return d; } };
const SS = (k, v) => { try { localStorage.setItem("anchorboard-" + k, String(v)); } catch (e) { /* this visit only */ } };

/** Seconds of quiet before the next animal comes out. */
export const HUSH_PACES = [5, 10, 20, 30, 60];
export const hushPace = () => { const v = +LS("hush-pace", 10); return HUSH_PACES.includes(v) ? v : 10; };
export function setHushPace(v) { if (HUSH_PACES.includes(v)) SS("hush-pace", v); paint(); }

/* ---------- the animals ---------- */
/* k, name, where it hides (x, y = the line it peeks over), how tall it stands (h), and its drawing (baseline y = 0, up is negative). */
const EYE = (x, y, r) => '<g class="hh-eye"><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#1B1B2F"/><circle cx="' + (x + r * 0.35) + '" cy="' + (y - r * 0.4) + '" r="' + (r * 0.38) + '" fill="#fff"/></g>';
const CHEEK = (x, y) => '<ellipse cx="' + x + '" cy="' + y + '" rx="1.9" ry="1.1" fill="#F08A9A" opacity=".55"/>';
export const ANIMALS = [
    { k: "hedgehog", n: "Hedgehog", x: 96, y: 148, h: 21, art:
        '<path d="M-15 3L-14-8-11-5-9-15-6-10-3-19 0-12 3-19 6-10 9-15 11-5 14-8 15 3Z" fill="#5A3D29"/>' +
        '<ellipse cx="0" cy="-3" rx="13" ry="10" fill="#7A563B"/><ellipse cx="0" cy="-5.5" rx="8" ry="6.8" fill="#EBCDA4"/>' +
        EYE(-3, -7.5, 1.5) + EYE(3, -7.5, 1.5) + '<circle cx="0" cy="-4.2" r="1.4" fill="#2A1A12"/>' + CHEEK(-5, -4) + CHEEK(5, -4) },
    { k: "bunny", n: "Bunny", x: 162, y: 156, h: 35, art:
        '<g fill="#DCD7EA"><ellipse cx="-5" cy="-25" rx="3.6" ry="10.5" transform="rotate(-10 -5 -25)"/><ellipse cx="5" cy="-25" rx="3.6" ry="10.5" transform="rotate(10 5 -25)"/></g>' +
        '<g fill="#F2A7B8"><ellipse cx="-5" cy="-25" rx="1.6" ry="7.5" transform="rotate(-10 -5 -25)"/><ellipse cx="5" cy="-25" rx="1.6" ry="7.5" transform="rotate(10 5 -25)"/></g>' +
        '<circle cx="0" cy="-9" r="10" fill="#EEEAF5"/>' + EYE(-3.6, -10, 1.7) + EYE(3.6, -10, 1.7) +
        '<path d="M-1.3-6.6h2.6L0-5z" fill="#E77F98"/><path d="M0-5v1.3M0-3.7q-1.4 1-2.6 0M0-3.7q1.4 1 2.6 0" stroke="#9C8FB0" stroke-width=".6" fill="none"/>' + CHEEK(-6, -6) + CHEEK(6, -6) },
    { k: "owl", n: "Owl", x: 38, y: 91, h: 24, art:
        '<path d="M-7-19l1.6-5.5 3.2 4zM7-19l-1.6-5.5-3.2 4z" fill="#6E5034"/>' +
        '<ellipse cx="0" cy="-11" rx="9" ry="11.5" fill="#94704B"/><ellipse cx="0" cy="-6" rx="6" ry="6.5" fill="#CDAE84"/>' +
        '<circle cx="-3.8" cy="-14" r="3.6" fill="#FFE9B8"/><circle cx="3.8" cy="-14" r="3.6" fill="#FFE9B8"/>' + EYE(-3.8, -14, 2) + EYE(3.8, -14, 2) +
        '<path d="M-1.3-11h2.6L0-8.4z" fill="#F2B33D"/>' },
    { k: "frog", n: "Frog", x: 212, y: 150, h: 15, art:
        '<g fill="#62B35C"><ellipse cx="0" cy="-4" rx="10.5" ry="7"/><circle cx="-5.2" cy="-10" r="3.8"/><circle cx="5.2" cy="-10" r="3.8"/></g>' +
        '<circle cx="-5.2" cy="-10.4" r="2.5" fill="#fff"/><circle cx="5.2" cy="-10.4" r="2.5" fill="#fff"/>' + EYE(-5.2, -10.4, 1.4) + EYE(5.2, -10.4, 1.4) +
        '<path d="M-5-3.4q5 3.6 10 0" stroke="#2E5E2B" stroke-width=".9" fill="none" stroke-linecap="round"/>' + CHEEK(-7, -4) + CHEEK(7, -4) },
    { k: "squirrel", n: "Squirrel", x: 89, y: 113, h: 29, art:
        '<path d="M5 0C17 0 18-14 13-22 9-29 2-27 4-21 6-16 12-17 11-10 10-4 5-3 5 0z" fill="#B0602A"/>' +
        '<path d="M-6-17l1-5.5 3.5 3.5zM6-17l-1-5.5-3.5 3.5z" fill="#A9582A"/>' +
        '<circle cx="0" cy="-12" r="8" fill="#C97A3E"/><ellipse cx="0" cy="-8.6" rx="4.6" ry="3.4" fill="#EFC79C"/>' +
        EYE(-3, -13.4, 1.5) + EYE(3, -13.4, 1.5) + '<circle cx="0" cy="-9.6" r="1" fill="#3A2214"/>' +
        '<ellipse cx="0" cy="-2.6" rx="2.6" ry="2.2" fill="#8A5A2B"/><path d="M-2.8-4h5.6a2.8 1.3 0 0 0-5.6 0z" fill="#5E3B1A"/>' + CHEEK(-5, -10) + CHEEK(5, -10) },
    { k: "raccoon", n: "Raccoon", x: 290, y: 127, h: 23, art:
        '<path d="M-10-15l1-7 5.5 4zM10-15l-1-7-5.5 4z" fill="#6F7283"/><path d="M-8.6-16l.5-3.6 2.8 2zM8.6-16l-.5-3.6-2.8 2z" fill="#2B2D3A"/>' +
        '<ellipse cx="0" cy="-10" rx="11" ry="10" fill="#8C8F9E"/>' +
        '<path d="M-10-11q5-4.6 10-1 5-3.6 10 1-2 4-6 3.6-3-.4-4-2-1 1.6-4 2-4 .4-6-3.6z" fill="#2B2D3A"/>' +
        '<circle cx="-4.4" cy="-11" r="2" fill="#fff"/><circle cx="4.4" cy="-11" r="2" fill="#fff"/>' + EYE(-4.4, -11, 1.15) + EYE(4.4, -11, 1.15) +
        '<ellipse cx="0" cy="-4.6" rx="5" ry="3.6" fill="#EEEEF3"/><circle cx="0" cy="-6" r="1.3" fill="#1B1B2F"/>' },
    { k: "turtle", n: "Turtle", x: 246, y: 152, h: 12, art:
        '<path d="M-15 1a9 7 0 0 1 18 0z" fill="#4E7D4C"/><path d="M-12.5 0a6.5 4.6 0 0 1 13 0" stroke="#3B623A" stroke-width=".9" fill="none"/><path d="M-6-6.4v6.4" stroke="#3B623A" stroke-width=".9"/>' +
        '<path d="M2-1q1-5 5-6" stroke="#93C27E" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="8" cy="-7.4" r="3.8" fill="#93C27E"/>' + EYE(9, -8.4, 1) +
        '<path d="M8.6-6q1.4.8 2.6 0" stroke="#3B623A" stroke-width=".6" fill="none"/>' },
    { k: "mole", n: "Mole", x: 43, y: 168, h: 13, art:
        '<ellipse cx="0" cy="-3" rx="8" ry="8.6" fill="#4B4458"/>' +
        '<circle cx="-3" cy="-6.6" r=".95" fill="#14121C"/><circle cx="3" cy="-6.6" r=".95" fill="#14121C"/>' +
        '<circle cx="0" cy="-3.6" r="2.1" fill="#F39AB0"/><ellipse cx="-7" cy="-.6" rx="3" ry="2" fill="#E9A2B4"/><ellipse cx="7" cy="-.6" rx="3" ry="2" fill="#E9A2B4"/>' },
];
const ALL = ANIMALS.length;

/* ---------- what the hollow is doing (one for the page: panels are rebuilt often) ---------- */
const H = { order: [], out: 0, quiet: 0, streak: 0, hidAt: -1e9, last: 0, best: 0, bestDay: "", savedBest: 0, voice: "silent" };
const today = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
function loadBest() { const t = today(); if (H.bestDay !== t) { H.bestDay = t; const [d, s] = String(LS("hush-best", "")).split("|"); H.best = d === t ? +s || 0 : 0; H.savedBest = H.best; } }
function shuffle() { const a = ANIMALS.map((x) => x.k); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } H.order = a; }
/** Every animal back into hiding (Start over, the mic stopping, or the room getting too loud). */
export function hushReset() { H.out = 0; H.quiet = 0; H.streak = 0; shuffle(); paint(); }
shuffle();

/* Seconds over the limit before they hide. roomSense counts how long the room has been over (and lets it drain twice as fast). */
const SCARE = 0.8, HIDE_SHOW = 3.2;
function step() {
    const m = micState(), now = performance.now(), dt = H.last ? Math.min(0.25, (now - H.last) / 1000) : 0; H.last = now;
    if (!m.on) { if (H.out || H.streak) { H.out = 0; H.quiet = 0; H.streak = 0; } return; }
    loadBest();
    const lim = VOICE_LIMIT[H.voice] || 1;
    if (m.over > SCARE) {   // too loud for long enough: everyone hides
        if (H.out) { H.hidAt = now; shuffle(); }
        H.out = 0; H.quiet = 0; H.streak = 0; return;
    }
    if (m.level <= lim) {
        H.streak += dt;
        if (now - H.hidAt > HIDE_SHOW * 1000 && H.out < ALL) { H.quiet += dt; if (H.quiet >= hushPace()) { H.quiet = 0; H.out++; } }
        if (H.streak > H.best) { H.best = H.streak; if (H.best - H.savedBest > 2) { H.savedBest = H.best; SS("hush-best", H.bestDay + "|" + Math.round(H.best)); } }
    }
}
const mmss = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); };
function words() {
    const m = micState(), now = performance.now(), lim = VOICE_LIMIT[H.voice] || 1;
    if (m.err) return [m.err, ""];
    if (!m.on) return [m.busy ? "Asking for the microphone…" : "Tap Listen. When the room is quiet, the animals come out.", ""];
    const sub = "Quiet for " + mmss(H.streak) + (H.best >= 5 ? " · Best today " + mmss(H.best) : "");
    if (now - H.hidAt < HIDE_SHOW * 1000) return ["Too loud! Everyone hid.", "They'll peek out again when it's quiet."];
    if (H.out >= ALL) return ["Everyone came out!", sub];
    if (m.level > lim) return ["Shh… they can hear you", sub];
    if (!H.out) return ["Shh… someone is about to peek out", sub];
    return [H.out + " of " + ALL + " friends are out", sub];
}

/* ---------- drawing ---------- */
let uid = 0;
function sceneSvg() {
    const u = "hh" + (++uid), clip = (id, d) => '<clipPath id="' + u + id + '" clipPathUnits="userSpaceOnUse">' + d + "</clipPath>";
    const above = (a) => clip(a.k, a.k === "owl" ? '<ellipse cx="38" cy="78" rx="11" ry="13"/>' : '<rect x="' + (a.x - 30) + '" y="0" width="60" height="' + a.y + '"/>');
    const animal = (a) => '<g clip-path="url(#' + u + a.k + ')"><g transform="translate(' + a.x + " " + a.y + ')"><g class="hh-a" data-k="' + a.k + '" style="--h:' + (a.h + 3) + 'px">' + a.art + "</g></g></g>";
    const A = Object.fromEntries(ANIMALS.map((a) => [a.k, a]));
    const stars = [[22, 14], [70, 9], [118, 22], [150, 7], [196, 18], [236, 10], [272, 24], [300, 12], [98, 38], [258, 42], [176, 34], [140, 48]].map(([x, y], i) => '<circle class="hh-star" cx="' + x + '" cy="' + y + '" r="' + (i % 3 ? 0.7 : 1.1) + '" style="animation-delay:' + (i * 0.37).toFixed(2) + 's"/>').join("");
    const flies = [[70, 100], [128, 92], [184, 108], [232, 96], [276, 104], [110, 124], [204, 126], [150, 116], [58, 132], [300, 116]].map(([x, y], i) => '<circle class="hh-fly" data-i="' + i + '" cx="' + x + '" cy="' + y + '" r="2.2" fill="url(#' + u + 'glow)" style="animation-delay:' + (i * 0.53).toFixed(2) + 's"/>').join("");
    return '<svg class="hh-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hush Hollow: a woodland at dusk with animals hiding">' +
        "<defs>" +
        '<linearGradient id="' + u + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1A45"/><stop offset=".45" stop-color="#22306A"/><stop offset=".72" stop-color="#5B4A86"/><stop offset="1" stop-color="#E7A35C"/></linearGradient>' +
        '<linearGradient id="' + u + 'water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D6FA3"/><stop offset="1" stop-color="#21426E"/></linearGradient>' +
        '<radialGradient id="' + u + 'glow"><stop offset="0" stop-color="#FFF3B0"/><stop offset=".35" stop-color="#F2B33D" stop-opacity=".9"/><stop offset="1" stop-color="#F2B33D" stop-opacity="0"/></radialGradient>' +
        ANIMALS.map(above).join("") + "</defs>" +
        '<rect width="320" height="180" fill="url(#' + u + 'sky)"/>' + stars +
        '<path d="M262 21a13 13 0 1 0 9 22.4A10.5 10.5 0 0 1 262 21z" fill="#FBE3A6"/>' +   // a crescent moon
        '<path d="M0 104q40-20 84-8t86-10 84 4 66 2V180H0z" fill="#2B3A72"/>' +   // far hills
        '<path d="M0 118q50-10 110-2t110-4 100 2V180H0z" fill="#2F5A47"/>' +      // the meadow
        // the tree, with the owl's hole
        '<path d="M26 152V40h24v112z" fill="#4A3324"/><path d="M30 60v80M44 50v70" stroke="#3B281C" stroke-width="2"/>' +
        '<g fill="#244A3A"><circle cx="20" cy="30" r="20"/><circle cx="48" cy="18" r="22"/><circle cx="66" cy="38" r="16"/><circle cx="10" cy="52" r="12"/></g>' +
        '<ellipse cx="38" cy="78" rx="11" ry="13" fill="#1E130C"/>' + animal(A.owl) + '<path d="M27 86a11 13 0 0 0 22 0" stroke="#5E4230" stroke-width="2" fill="none"/>' +
        // the stump the squirrel hides behind
        animal(A.squirrel) + '<path d="M78 113h22v17H78z" fill="#6E4B30"/><ellipse cx="89" cy="113" rx="11" ry="3.4" fill="#A47C52"/><ellipse cx="89" cy="113" rx="5.5" ry="1.6" fill="none" stroke="#7E5B3A" stroke-width=".7"/>' +
        // the bush the raccoon hides behind
        animal(A.raccoon) + '<g fill="#26503D"><circle cx="280" cy="140" r="13"/><circle cx="298" cy="134" r="14"/><circle cx="314" cy="142" r="12"/><circle cx="292" cy="150" r="13"/></g>' +
        '<g fill="#3B6E52"><circle cx="286" cy="136" r="3"/><circle cx="304" cy="140" r="2.4"/><circle cx="296" cy="148" r="2.6"/></g>' +
        // the pond: frog and turtle come up out of the water
        '<ellipse cx="228" cy="152" rx="44" ry="11" fill="url(#' + u + 'water)"/><path d="M196 150q16-3 32-1M232 156q14 2 26-2" stroke="#7FA9D6" stroke-width=".8" fill="none" opacity=".7"/>' +
        animal(A.frog) + animal(A.turtle) + '<ellipse cx="226" cy="155" rx="7" ry="2" fill="#3F8A4A"/><path d="M226 155l5-1.6" stroke="#2F5A47" stroke-width=".8"/>' +
        // the bunny's burrow
        '<ellipse cx="162" cy="156" rx="12" ry="4" fill="#1C120B"/>' + animal(A.bunny) + '<path d="M138 164q6-10 14-8 10 4 20 0 8-2 14 8z" fill="#6B4A2E"/>' +
        // the hedgehog's log
        animal(A.hedgehog) + '<rect x="62" y="147" width="70" height="15" rx="7.5" fill="#7A5434"/><path d="M70 152h40M76 157h30" stroke="#5E3E25" stroke-width="1.1" stroke-linecap="round"/>' +
        '<ellipse cx="130" cy="154.5" rx="4.6" ry="7.5" fill="#B48A5E"/><ellipse cx="130" cy="154.5" rx="2.4" ry="4" fill="none" stroke="#7A5434" stroke-width=".8"/>' +
        '<path d="M0 162q80-6 160 0t160 0V180H0z" fill="#22463A"/>' +   // the near ground
        // the mole's mound
        animal(A.mole) + '<path d="M27 173q6-8 16-6 10-2 16 6z" fill="#5A3D26"/>' +
        '<g stroke="#3D7A55" stroke-width="1.2" stroke-linecap="round"><path d="M110 176l-2-6M113 176l1-7M116 176l3-5M196 174l-2-5M199 174l1-6M262 176l-2-6M265 176l2-5M150 178l-1-5M153 178l2-5"/></g>' +
        flies + '<g class="hh-shh"><rect x="104" y="62" width="112" height="30" rx="15" fill="#0B2559" opacity=".88"/><text x="160" y="82.5" text-anchor="middle">Shh!</text></g></svg>';
}

/** The panel's body. api: the board's panel api (S, el, push). */
export function hushBody(api) {
    const { el } = api, T = api.S.tools; H.voice = T.work || "silent"; setVoice(H.voice);
    const box = el("div", "hush");
    const sc = el("div", "hh-scene"); sc.innerHTML = sceneSvg(); box.appendChild(sc);
    const bar = el("div", "hh-bar"); bar.append(el("i", "hh-fill"), el("b", "hh-lim")); sc.appendChild(bar);
    const row = el("div", "hh-row"), go = el("button", "hh-go", "Listen"); go.type = "button";
    go.onclick = (e) => { e.stopPropagation(); if (micState().on) { micStop(); hushReset(); } else micStart(); };
    const txt = el("div", "hh-txt"); txt.append(el("p", "hh-say"), el("p", "hh-sub")); row.append(go, txt); box.appendChild(row);
    // Remote and Board Builder only (hidden on the projected board): how quiet, and Start over
    const set = el("div", "minis setup hh-set");
    [["silent", "Silent"], ["whisper", "Whisper"], ["partner", "Partner"], ["group", "Group"]].forEach(([v, n]) => {
        const b = el("button", null, n); b.type = "button"; b.title = "Animals stay out up to a " + n.toLowerCase() + " voice"; b.setAttribute("aria-pressed", String(H.voice === v));
        b.onclick = (e) => { e.stopPropagation(); if (T.work !== v) { T.work = v; api.push(); } }; set.appendChild(b);
    });
    const again = el("button", null, "Start over"); again.type = "button"; again.title = "Send every animal back into hiding"; again.onclick = (e) => { e.stopPropagation(); hushReset(); };
    set.appendChild(again); box.appendChild(set);
    paintOne(box, true); return box;
}

function paintOne(box, fresh) {
    const m = micState(), outSet = new Set(H.order.slice(0, H.out)), lim = VOICE_LIMIT[H.voice] || 1, now = performance.now();
    box.classList.toggle("on", m.on); box.classList.toggle("hid", now - H.hidAt < 1400); box.classList.toggle("all", H.out >= ALL);
    box.classList.toggle("uneasy", m.on && m.level > lim && H.out > 0);
    box.querySelectorAll(".hh-a").forEach((a) => {
        const want = outSet.has(a.dataset.k), has = a.classList.contains("out");
        if (want && !has) { a.classList.add("out"); if (!fresh) a.classList.add("peek"); }
        else if (!want && has) a.classList.remove("out", "peek");
    });
    const lit = m.on ? Math.min(10, Math.floor(H.streak / Math.max(3, hushPace() * ALL / 10))) : 0;
    box.querySelectorAll(".hh-fly").forEach((f) => f.classList.toggle("lit", +f.dataset.i < lit));
    const f = box.querySelector(".hh-fill"); if (f) f.style.width = Math.round((m.on ? m.level : 0) * 100) + "%";
    const l = box.querySelector(".hh-lim"); if (l) l.style.left = Math.round(lim * 100) + "%";
    const [say, sub] = words(), s1 = box.querySelector(".hh-say"), s2 = box.querySelector(".hh-sub");
    if (s1 && s1.textContent !== say) s1.textContent = say; if (s2 && s2.textContent !== sub) s2.textContent = sub;
    const go = box.querySelector(".hh-go"); if (go) { const t = m.on ? "Stop" : m.busy ? "…" : "Listen"; if (go.textContent !== t) go.textContent = t; go.setAttribute("aria-pressed", String(m.on)); }
}
function paint() { document.querySelectorAll(".hush").forEach((b) => paintOne(b, false)); }
onMicFrame(() => { step(); paint(); });

/** What a minimized Hush Hollow chip says. */
export function hushChip() {
    const m = micState();
    if (!m.on) return { v: "Not listening" };
    if (performance.now() - H.hidAt < HIDE_SHOW * 1000) return { v: "They hid!", tone: "red" };
    return { v: H.out + " of " + ALL + " out", tone: H.out >= ALL ? "amber" : "green" };
}