// The trial page's Arcade tab: the real solo.html page (js/soloPage.js), with this page standing in for the Student hub (js/hubSolo.js).
import * as VC from "../../../js/coveCore.js"; import { keeper } from "../cove-bot.js"; import QS from "./questions.js";
const W = { mast: { n: "Crow's Nest", one: "Climb alone", two: "Race Maya" }, cove: { n: "Lighthouse Defense", one: "Play alone", two: "Duel Maya, side by side" } }[__GAME__];
const box = document.getElementById("arcade"), LK = "";
let f = null, race = false, beat = 0, SD = 1, mineAt = null;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const post = (m) => f && f.contentWindow && f.contentWindow.postMessage(m, self.origin === "null" ? "*" : self.origin);
function menu(said) {
    clearInterval(beat); f = null; const c = el("div", "arpick"), row = el("div", "arrow"); c.append(el("h2", null, said || W.n + " in the Arcade"), el("p", null, "Students reach it from their hub. Try both ways."));
    [[W.one, 0], [W.two, 1]].forEach(([t, r]) => { const b = el("button", "argo", t); b.type = "button"; b.onclick = () => play(!!r); row.append(b); }); c.append(row); box.replaceChildren(c);
}
function play(r) { race = r; mineAt = null; SD = 1 + Math.floor(Math.random() * 1e6); f = el("iframe"); f.title = W.n + " in the Arcade"; f.allow = "autoplay; fullscreen"; f.src = (window.__AT__ || "") + "arcade.html"; box.replaceChildren(f); }
window.addEventListener("message", (e) => {
    if (!f || e.source !== f.contentWindow || !e.data) return; const d = e.data;
    if (d.t === "ready") {
        try { f.contentWindow.focus(); } catch (x) { /* ok */ }
        post({ t: "begin", g: __GAME__, key: "trial", nm: "You", lk: LK, now: ["8.14", "8.16"], old: ["8.4", "8.9"], cl: {}, sets: null, race: race ? { at: 5000, sd: SD } : null });
        if (race && __GAME__ === "cove") maya(f); else if (race) { const t0 = Date.now() + 5000; beat = setInterval(() => { const s = (Date.now() - t0) / 1000; if (s < 0) return; const v = Math.floor(s * 2.2 / 6) * 6; post({ t: "rivals", list: [{ nm: "Maya", v, h: Math.min(600, v), l: 0, lk: "" }] }); }, 4000); }
    } else if (d.t === "live") mineAt = d; else if (d.t === "done") menu("You finished with " + (+d.v || 0).toLocaleString() + " points"); else if (d.t === "leave") menu();
});
/** Maya's cove, by the real rules (tools/arena/cove-bot.js). Her page would send this; here it goes straight across. */
async function maya(mine) {
    const end = Date.now() + 5000 + 300e3, on = () => f === mine && Date.now() < end, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), s = VC.fresh(QS.length, SD, { big: 2, secs: 300 }); let r = SD * 7 + 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, hap = (e) => VC.apply(s, e, QS), say = async () => { if (f === mine) post({ t: "rivals", list: [{ nm: "Maya", v: s.sc, h: s.lb, l: s.wv, b: VC.writeCove(s), lk: "" }] }); };
    await sleep(2500); await say(); await sleep(2500); await say(); await keeper({ s, qs: QS, acc: 0.75, qt: 16, wise: 0.9, rnd, hap, on, left: () => (end - Date.now()) / 1000, sleep, save: say, both: (j) => { const b = VC.readBig(mineAt && mineAt.h); return !!b && b.j === j; }, first: async (j) => { const b = VC.readBig(mineAt && mineAt.h), me = VC.readBig(s.lb); return !b || b.j !== j || !b.ok || b.ds > me.ds; } });
}
menu();
