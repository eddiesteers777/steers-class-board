// Unit test for js/morph.js: handlers built against the detached copy must see the live field.
// Run: python3 -m http.server 5000 --bind 127.0.0.1 (repo root), then node tools/board/morph.test.mjs
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const b = await chromium.launch(), pg = await b.newPage();
await pg.goto("http://127.0.0.1:5000/play.html", { waitUntil: "domcontentloaded" });
const out = await pg.evaluate(async () => {
    const { morph } = await import("/js/morph.js?v=2");
    const got = { chk: [], len: [], song: [] };
    const host = document.createElement("div"); document.body.append(host);
    const build = (on, mins) => {
        const p = document.createElement("div");
        const i = document.createElement("input"); i.type = "checkbox"; i.checked = on; i.onchange = () => got.chk.push(i.checked);
        const len = document.createElement("select"); ["5", "10", "15"].forEach((m) => { const o = document.createElement("option"); o.value = m; o.textContent = m; len.append(o); });
        len.value = mins; len.onchange = () => got.len.push(+len.value);
        const pick = document.createElement("select"); ["a", "b"].forEach((m) => { const o = document.createElement("option"); o.value = m; o.textContent = m; pick.append(o); });
        const bt = document.createElement("button"); bt.onclick = () => got.song.push(pick.value);
        p.append(i, len, pick, bt); return p;
    };
    const fire = (n, t) => n.dispatchEvent(new Event(t, { bubbles: true }));
    for (let r = 0; r < 3; r++) {   // first draw + two redraws, all with the old state
        const next = build(true, "10"); if (!host.firstChild) host.append(...next.childNodes); else morph(host, next);
    }
    const [i, len, pick, bt] = host.children;
    i.checked = false; fire(i, "change");
    len.value = "15"; fire(len, "change");
    pick.value = "b"; bt.click();
    morph(host, build(false, "15"));   // redraw with the new state, then change again
    host.children[0].checked = true; fire(host.children[0], "change");
    return { got, keptNode: host.children[0] === i };
});
console.log(JSON.stringify(out));
const ok = JSON.stringify(out.got) === JSON.stringify({ chk: [false, true], len: [15], song: ["b"] }) && out.keptNode;
console.log(ok ? "PASS morph keeps handlers on the live field" : "FAIL"); await b.close(); process.exit(ok ? 0 : 1);
