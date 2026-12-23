// The trial page's Arcade tab: the real solo.html page (js/soloPage.js), with this page standing in for the Student hub (js/hubSolo.js).
const box = document.getElementById("arcade"), LK = "";
let f = null, race = false, beat = 0;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const post = (m) => f && f.contentWindow && f.contentWindow.postMessage(m, self.origin === "null" ? "*" : self.origin);
function menu(said) {
    clearInterval(beat); f = null; const c = el("div", "arpick"), row = el("div", "arrow"); c.append(el("h2", null, said || "Harbor Glass in the Arcade"), el("p", null, "Students reach it from their hub. Try both ways."));
    [["Draw alone", 0], ["Race Maya", 1]].forEach(([t, r]) => { const b = el("button", "argo", t); b.type = "button"; b.onclick = () => play(!!r); row.append(b); }); c.append(row); box.replaceChildren(c);
}
function play(r) { race = r; f = el("iframe"); f.title = "Harbor Glass in the Arcade"; f.allow = "autoplay; fullscreen"; f.src = "arcade.html"; box.replaceChildren(f); }
window.addEventListener("message", (e) => {
    if (!f || e.source !== f.contentWindow || !e.data) return; const d = e.data;
    if (d.t === "ready") {
        try { f.contentWindow.focus(); } catch (x) { /* ok */ }
        post({ t: "begin", g: "glass", key: "trial", nm: "You", lk: LK, now: ["8.14", "8.16"], old: ["8.4", "8.9"], cl: {}, sets: null, race: race ? { at: 5000 } : null });
        if (race) { const t0 = Date.now() + 5000; beat = setInterval(() => { const s = (Date.now() - t0) / 1000; if (s < 0) return; const v = Math.floor(s / 22) * 10 + Math.floor(s / 66) * 20; post({ t: "rivals", list: [{ nm: "Maya", v, h: Math.floor(s / 66), l: 0, lk: "" }] }); }, 4000); }
    } else if (d.t === "done") menu("You finished with " + (+d.v || 0).toLocaleString() + " points"); else if (d.t === "leave") menu();
});
menu();
