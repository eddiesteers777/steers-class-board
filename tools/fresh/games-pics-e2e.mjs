// Pictures in Vault Raid, exit tickets and the board games (Phase 6b, Dec 4, 2026), end to end against the Firebase
// emulators with real student pages (play.html, guest sign-in, database rules on):
//  1. the Question Maker's Fresh numbers, 8th Accelerated, Alg I.11 + Alg I.13 with "Include graphs and number lines" ticked:
//     the set holds picture questions, each with its four choices; the Maker's list draws them; saved like any set.
//  2. Vault Raid with that set for 6th period: two students on Chromebook-size pages see the graph or number line with every
//     choice on screen; Ava picks the right choice, Ben a wrong one; the Remote scores them exactly; nothing secret is sent.
//  3. Game over, "Go over the missed questions": the board draws Ben's missed picture question on a white card.
//  4. The exit ticket's Fresh numbers for Alg I.13 lists the picture types ("· picture"); two are picked; students see the
//     graph; the Remote checks the answers.
//  5. Every board game (11) on a set of picture questions: the board (1920×1080) draws the picture and the four choices,
//     all of it inside the screen.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0).
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/fresh/games-pics-e2e.mjs <dir>"
import fs from "node:fs";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const G = await import(new URL("../../js/freshGames.js", import.meta.url).href);
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./shots";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents";
const H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
function dec(f) {
  if (!f) return null;
  if ("nullValue" in f) return null; if ("booleanValue" in f) return f.booleanValue; if ("integerValue" in f) return +f.integerValue; if ("doubleValue" in f) return f.doubleValue; if ("stringValue" in f) return f.stringValue;
  if ("arrayValue" in f) return (f.arrayValue.values || []).map(dec);
  if ("mapValue" in f) return Object.fromEntries(Object.entries(f.mapValue.fields || {}).map(([k, x]) => [k, dec(x)]));
  return null;
}
async function get(path) { const r = await fetch(EMU + "/" + path, { headers: H }); if (!r.ok) return null; const j = await r.json(); return dec({ mapValue: { fields: j.fields } }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [], logs = [];
const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };
fs.mkdirSync(OUT, { recursive: true });
await fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function newCtx(w, h) {
  const c = await browser.newContext({ viewport: { width: w, height: h } });
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  return c;
}
const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error") logs.push(tag + " " + m.text()); }); };
await fetch(EMU + "/access?documentId=teacher@example.com", { method: "POST", headers: H, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const names = ["Ava R.", "Ben S."];
// a set of picture questions only, for the board games (part 5): straight from the templates, as the Maker would save it
const P = await import(new URL("../../js/freshPics.js", import.meta.url).href);
const picOnly = P.TEMPLATES.map((t) => G.gameQ(P.build(t.id, "boardgames")));   // one question of every picture type (9)
const picCats = ["7.4", "Alg I.11", "Alg I.13"].map((s) => ({ n: "AL " + s, clues: picOnly.filter((x) => x.std === s).slice(0, 5).map((x, i) => ({ p: (i + 1) * 100, q: x.q, a: x.a, ch: x.ch, st: x.st })) })).filter((c) => c.clues.length);
const T = await newCtx(1366, 768);
const t0 = await T.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names, picCats }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachpics", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "6th": names }, at: Date.now() });
  await F.setDoc(d("games/s_picg"), { id: "picg", title: "Picture games", cats: picCats, final: null, at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "picg", title: "Picture games", cats: picCats.length, clues: picCats.reduce((n, c) => n + c.clues.length, 0), final: false, per: ["6th"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, picCats });
await t0.close();
const room = () => get("teacher/" + uid + "/games/room");

// ---- 1. the Question Maker
const M = await T.newPage(); watch(M, "maker"); M.on("dialog", (d) => d.accept());
// The Maker draws a random mix of text and picture types; redraw (up to 6 times) until the set holds at least 4 pictures,
// so the student and review checks below always have enough to work with (Dec 4: one run drew only 1).
let mSvg = 0;
for (let tries = 0; tries < 6 && mSvg < 4; tries++) {
  if (tries) await M.evaluate(() => localStorage.removeItem("anchorboard-maker-draft"));   // a reload would bring the last draw back
  await M.goto(BASE + "/maker.html?emu&pack=calera&per=6th"); await M.waitForSelector("#fresh", { timeout: 30000 }); await sleep(1500);
  await M.click("#fresh"); await M.waitForSelector("#freshDlg[open]");
  if (!tries) check((await M.$eval("#frCls", (s) => s.value)) === "8th-acc", "6th period's class (8th Accelerated) comes first");
  const want = ["AL Alg I.11", "AL Alg I.13"];
  for (const tx of (await M.$$eval("#frStds label", (l) => l.map((x) => x.textContent.trim())))) { const lab = M.locator("#frStds label", { hasText: new RegExp("^\\s*" + tx.replace(/\./g, "\\.") + "\\s*$") }); /* exact: "AL 8.1" must not match "AL 8.11" */ if ((await lab.locator("input").isChecked()) !== want.includes(tx)) await lab.click(); await sleep(150); }
  if (!tries) check(JSON.stringify(await M.$$eval("#frStds label", (l) => l.filter((x) => x.querySelector("input").checked).map((x) => x.textContent.trim()))) === JSON.stringify(want), "Alg I.11 and Alg I.13 picked");
  if (!tries) check(await M.isVisible("#frPicsRow") && (await M.$eval("#frPics", (i) => i.checked)), "\"Include graphs and number lines\" shows, ticked: " + (await M.textContent("#frPicsRow")).trim());
  await M.selectOption("#frN", "6"); await M.selectOption("#frLv", "mixed");
  await M.screenshot({ path: OUT + "/gp-1-maker-dialog.png" });
  await M.click("#frGo");
  await M.waitForFunction(() => document.querySelectorAll("#list li").length === 12, null, { timeout: 5000 });
  mSvg = await M.$$eval("#list li svg", (s) => s.length);
  if (mSvg < 4) console.log("     the Maker drew only " + mSvg + " pictures; drawing again");
}
await M.screenshot({ path: OUT + "/gp-2-maker-set.png", fullPage: true });
await M.click("#save"); await sleep(2500);
const idx = await get("teacher/" + uid + "/games/index"), meta = idx.sets[idx.sets.length - 1];
const set = await get("teacher/" + uid + "/games/s_" + meta.id), clues = set.cats.flatMap((c) => c.clues), pics = clues.filter((k) => k.q.includes("[["));
check(pics.length >= 2 && pics.every((k) => k.ch && k.ch.length === 4 && k.ch.includes(k.a) && /\]\]$/.test(k.q)), "the saved set holds " + pics.length + " of " + clues.length + " picture questions, each whole with four choices");
check(mSvg >= pics.length, "the Maker's list draws them (" + mSvg + " pictures)");
await M.close();

// ---- 2. Vault Raid
const A1 = await T.newPage(); watch(A1, "remote");
await A1.goto(BASE + "/remote.html?emu&screen=live&period=6th&vset=" + meta.id);
await A1.waitForSelector("text=Open the room", { timeout: 30000 });
for (const label of ["Students must show work before they can submit", "Step-by-step help after a miss"]) { const l = A1.locator("label.gpchk", { hasText: label }); if (await l.count()) await l.locator("input").evaluate((n) => { if (n.checked) n.click(); }); }
await A1.click("text=Open the room"); await A1.waitForSelector("text=Start the game", { timeout: 20000 });
const code = (await room()).code; console.log("room", code);
const B = await newCtx(1920, 1080), board = await B.newPage(); watch(board, "board");   // the Promethean board, signed in as the teacher
await board.goto(BASE + "/__t.html?emu"); await board.evaluate(async () => { const { auth } = await import("/js/firebase.js"); const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"); await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachpics", email: "teacher@example.com", email_verified: true, name: "Test Teacher" }))); });
await board.goto(BASE + "/board.html?emu&pack=calera"); await sleep(4000);
const kids = [];
for (let i = 0; i < 2; i++) {
  const c = await newCtx(1366, 768), pg = await c.newPage(); watch(pg, "kid" + i); kids.push(pg);
  await pg.goto(BASE + "/play.html?emu&code=" + code);
  await pg.waitForSelector(".pname, form.pform button.pbtn.go:not([disabled])", { timeout: 20000 });
  if (!(await pg.$(".pname"))) { await pg.click("form.pform button.pbtn.go"); await pg.waitForSelector(".pname", { timeout: 20000 }); }
  await pg.locator(".pname", { hasText: names[i] }).click();
  for (const d of ["1", "2", String(3 + i)]) await pg.click(".pkey:text-is('" + d + "')");
  await pg.click("button:has-text('Join the game')");
}
await sleep(3000);
check(Object.keys((await room()).players || {}).length === 2, "both students joined");
await A1.click("text=Start the game"); await sleep(2500);
const seen = { 0: 0, 1: 0 }, sent = { 0: [0, 0], 1: [0, 0] }, leaks = [];
let fitOk = true, fitMsg = "", shotDone = { graph: 0, nline: 0 };
async function play(i, right) {
  const pg = kids[i];
  for (let step = 0; step < 14 && seen[i] < 3; step++) {
    for (let w = 0; w < 20 && !(await pg.$(".pq")); w++) {   // other Vault Raid screens between questions (a hack, a new code, a wait)
      const b = pg.locator("button:has-text('Back to questions'), button:has-text('Set a new code'), button:has-text('Next question'), button:has-text('Skip'), button:has-text('Not now'), button:has-text('Keep going')");
      if (await b.count()) await b.first().click().catch(() => {});
      if (await pg.$(".pkey")) { for (const d of ["4", "5", "6"]) await pg.click(".pkey:text-is('" + d + "')").catch(() => {}); await pg.locator("button:has-text('Lock my vault'), button:has-text('Join the game'), button:has-text('Save')").first().click().catch(() => {}); }
      await sleep(800);
    }
    if (!(await pg.$(".pq"))) { await pg.screenshot({ path: OUT + "/gp-stuck-" + i + ".png" }); console.log("     stuck: " + names[i] + " sees: " + (await pg.evaluate(() => document.querySelector("main")?.innerText.slice(0, 300).replace(/\s+/g, " ")))); break; }
    const r = await room(), p = Object.values(r.players).find((x) => x.nm === names[i]), q = r.qs[p.ord[p.qn % p.ord.length]];
    const isPic = String(q.q).includes("[["), k = q.ch.indexOf(right || !isPic ? q.a : q.ch.find((c) => c !== q.a));
    // wait until the page shows the question the room says (the room can be a moment ahead of the screen)
    const words = String(q.q).replace(/\[\[[a-z]+ \{.*?\}\]\]/g, "").replace(/[{}\/\s]/g, "");
    await pg.waitForFunction((w) => { const e = document.querySelector(".pq"); if (!e) return false; const c = e.cloneNode(true); c.querySelectorAll("svg").forEach((x) => x.remove()); return c.textContent.replace(/[{}\/\s]/g, "") === w; }, words, { timeout: 8000 }).catch(() => {});
    if (isPic) await pg.waitForSelector(".pq svg", { timeout: 6000 }).catch(() => {});
    if (isPic) {
      seen[i]++;
      const v = await pg.evaluate(() => { const s = document.querySelector(".pq svg"), ch = [...document.querySelectorAll(".pachoice")], go = document.querySelector("form.ans button.pbtn.go"), b = (e) => e && e.getBoundingClientRect();
        return { svg: s ? [Math.round(b(s).width), Math.round(b(s).height), Math.round(b(s).bottom)] : null, n: ch.length, lastCh: ch.length ? Math.round(b(ch[ch.length - 1]).bottom) : 0, go: go ? Math.round(b(go).bottom) : 0, vh: innerHeight, kind: s && s.closest(".fig-nline") ? "nline" : "graph" }; });
      if (!v.svg || v.svg[0] < 150 || v.n !== 4 || v.lastCh > v.vh || v.go > v.vh || v.svg[2] > v.vh) { fitOk = false; fitMsg += JSON.stringify(v) + " "; }
      if (!shotDone[v.kind]) { shotDone[v.kind] = 1; await pg.screenshot({ path: OUT + "/gp-3-student-" + v.kind + ".png" }); console.log("     " + names[i] + " sees a " + v.kind + ": " + JSON.stringify(v)); }
    }
    await pg.click(".pachoice >> nth=" + k); await pg.click("form.ans button.pbtn.go"); await sleep(1800);
    if (isPic) sent[i][q.ch[k] === q.a ? 0 : 1]++;
    const nx = pg.locator("button:has-text('Next question')"); if (await nx.count()) await nx.first().click();
    else if (await pg.$(".pachoice")) { const r2 = await room(), p2 = Object.values(r2.players).find((x) => x.nm === names[i]), q2 = r2.qs[p2.ord[p2.qn % p2.ord.length]]; if (q2 === q || q2.q === q.q) { await pg.click(".pachoice >> nth=" + q2.ch.indexOf(q2.a)); await pg.click("form.ans button.pbtn.go"); await sleep(1500); const n2 = pg.locator("button:has-text('Next question')"); if (await n2.count()) await n2.first().click(); } }
    const b = pg.locator("button:has-text('Set a new code'), button:has-text('Back to questions')"); if (await b.count()) await b.first().click();
    await sleep(700);
  }
}
await Promise.all([play(0, true), play(1, false)]);
check(seen[0] >= 2 && seen[1] >= 2, "both students got picture questions (Ava " + seen[0] + ", Ben " + seen[1] + ")");
check(fitOk, "every picture is drawn at a readable size with all four choices and Submit on a 1366×768 screen" + (fitMsg ? ": " + fitMsg : ""));
const r1 = await room(), lgOf = (nm) => Object.values(r1.players).find((x) => x.nm === nm).lg || [];
const picRes = (nm) => lgOf(nm).filter((x) => String(r1.qs[x.i].q).includes("[[")).map((x) => (x.ok ? 1 : 0));
check(picRes("Ava R.").length >= 2 && picRes("Ava R.").every((x) => x === 1), "Ava's picture answers all scored right: " + picRes("Ava R.").join(""));
check(picRes("Ben S.").length >= 2 && picRes("Ben S.").every((x) => x === 0), "Ben's wrong choices all scored wrong on the first try: " + picRes("Ben S.").join(""));
for (let i = 0; i < 2; i++) { const id = Object.keys(r1.players).find((x) => r1.players[x].nm === names[i]), s = await get("rooms/" + code + "/s/" + id); if (s && s.q && Object.keys(s.q).some((k) => !["n", "c", "t", "f", "ch"].includes(k))) leaks.push(names[i] + ": " + Object.keys(s.q).join(",")); }
check(leaks.length === 0, "students get only the question and its choices" + (leaks.length ? ": " + leaks.join(" ") : ""));
await board.screenshot({ path: OUT + "/gp-4-board-playing.png" });

// ---- 3. Game over and going over a missed picture question on the board
await A1.click("text=End the game"); await A1.click("text=Tap again to end");
await A1.waitForSelector("text=Game over", { timeout: 10000 }); await sleep(1500);
const missPic = (await A1.$$eval(".vrmissq", (n) => n.filter((x) => x.querySelector("svg")).length));
const goOver = A1.locator("text=Go over the missed questions");
if (await goOver.count()) {
  await goOver.click(); await sleep(1200);
  let found = false;
  for (let j = 0; j < 12 && !found; j++) {
    await sleep(1500);
    const v = await board.evaluate(() => { const s = document.querySelector(".vrrevq svg, .wbq svg"); if (!s) return null; const b = s.getBoundingClientRect(), f = s.closest(".fig"); return { w: Math.round(b.width), bottom: Math.round(b.bottom), vh: innerHeight, bg: getComputedStyle(f).backgroundColor }; });
    if (v) { found = true; check(v.w >= 250 && v.bottom <= v.vh && v.bg === "rgb(255, 255, 255)", "the board draws the missed picture question on a white card: " + JSON.stringify(v)); await board.screenshot({ path: OUT + "/gp-5-board-review.png" }); }
    else { const nx = A1.locator("#livePanel button:has-text('Next')"); if (await nx.count()) await nx.first().click(); else break; }
  }
  if (!found) { await board.screenshot({ path: OUT + "/gp-5-board-review-miss.png" }); await A1.screenshot({ path: OUT + "/gp-5-remote-review-miss.png" }); }
  check(found, "a missed picture question came up in the board review");
  console.log("     (the board's review draws it on the whiteboard card: shot gp-5-board-review.png)");
  await A1.click("#livePanel button:has-text('Back to final scores')").catch(() => A1.click("#livePanel button:has-text('Done')").catch(() => {})); await sleep(1000);
} else check(false, "Go over the missed questions is there");
console.log("     missed list on the Remote shows " + missPic + " pictures");

// ---- 4. the exit ticket: picture types for Alg I.13
await A1.click("#livePanel button:has-text('Exit ticket')");
await A1.waitForSelector("text=Pick the exit ticket"); await A1.click("#livePanel button:has-text('Clear')");
await A1.waitForSelector("#livePanel select[aria-label=Standard]", { timeout: 20000 });
await A1.selectOption("#livePanel select[aria-label=Standard]", "Alg I.13");
await A1.waitForSelector("#livePanel .vrexpfresh .vrexpq", { timeout: 20000 });
const fr = A1.locator("#livePanel .vrexpfresh .vrexpq"), labels = await fr.allTextContents(), picIdx = labels.map((x, i) => (/picture/.test(x) ? i : -1)).filter((i) => i >= 0);
check(picIdx.length === 4 && (await A1.$$eval("#livePanel .vrexpfresh .vrexpq svg", (s) => s.length)) === 4, "the exit ticket's Fresh numbers list the 4 Alg I.13 picture types, drawn, marked \"picture\"");
await fr.nth(picIdx[0]).click(); await fr.nth(picIdx[2]).click();
await A1.screenshot({ path: OUT + "/gp-6-exit-picker.png" });
await A1.click("#livePanel button:has-text('Start the exit ticket (2 questions)')"); await sleep(2500);
const ex = (await room()).exit;
check(ex.qs.length === 2 && ex.qs.every((q) => q.q.includes("[[graph") && q.ch.length === 4 && q.ch.includes(q.a)), "the ticket holds two graph questions with their choices");
const idOf = (r, nm) => Object.keys(r.players).find((x) => r.players[x].nm === nm);
for (let i = 0; i < 2; i++) {
  const pg = kids[i];
  for (let j = 0; j < 2; j++) {
    await pg.waitForSelector(".pq svg", { timeout: 15000 });
    let r = await room(); for (let w = 0; w < 10 && ((r.exit.res || {})[idOf(r, names[i])] || []).length !== j; w++) { await sleep(800); r = await room(); }
    const q = ex.qs[j];
    if (i === 0 && j === 0) await pg.screenshot({ path: OUT + "/gp-7-student-exit.png" });
    const want = i === 0 ? q.a : q.ch.find((c) => c !== q.a);
    await pg.click(".pachoice >> nth=" + q.ch.indexOf(want)); await pg.click("form.ans button.pbtn.go"); await sleep(2000);
  }
}
let CUR = null;
for (let w = 0; w < 10; w++) { CUR = await room(); const n = Object.values(CUR.exit.res || {}).reduce((a, x) => a + x.length, 0); if (n >= 4) break; await sleep(1000); }
const res = names.map((nm) => (CUR.exit.res[idOf(CUR, nm)] || []).map((x) => (x.ok ? 1 : 0)).join(""));
check(res[0] === "11" && res[1] === "00", "the Remote checks the picture exit ticket: Ava " + res[0] + ", Ben " + res[1]);
await A1.screenshot({ path: OUT + "/gp-8-exit-remote.png" });

// ---- 5. every board game on a set of picture questions
const KINDS = ["board", "chests", "versus", "shots", "tiles", "race", "bingo", "tug", "rapid", "wheel", "code"];
const gameRes = [];
for (const kind of KINDS) {
  await fetch(EMU + "/teacher/" + uid + "/games/live_6th", { method: "DELETE", headers: H });   // one game at a time per period: end the last one
  await sleep(1500);
  for (let tr = 0; tr < 3; tr++) {   // the Remote's cache can still hold the last game for a moment: try the link again
    await A1.goto(BASE + "/remote.html?emu&screen=game&period=6th&set=picg&game=" + kind); await sleep(4500);
    if (!/No game is running/.test(await board.textContent("body"))) break;
  }
  if (kind === "board") { for (const pg of [A1, board]) { const tile = pg.locator(".gtile:not(.used)").first(); if (!(await board.$(".gq")) && await tile.count()) { await tile.click().catch(() => {}); await sleep(2500); } } }
  if (kind === "wheel") { const sp = A1.locator("button:has-text('Spin')").first(); if (await sp.count()) { await sp.click(); await sleep(5000); } }
  if (kind === "tiles") { await A1.fill("input[aria-label='Mystery phrase']", "slope").catch(() => {}); await A1.click("button:has-text('Hide it and start')").catch(() => {}); await sleep(2500); }
  if (kind === "rapid") {   // Dec 4: one run's tap came before the button was ready, so the round never started: wait for it and try again
    for (let tr = 0; tr < 4 && !(await board.$(".gq")); tr++) { const st = A1.locator("button:has-text('Start the round')").first(); await st.waitFor({ timeout: 8000 }).catch(() => {}); await st.click().catch(() => {}); await sleep(2500); }
  }
  const all = [], seenQ = new Set();
  for (let step = 0; step < (kind === "board" || kind === "race" ? 9 : 1); step++) {
    await sleep(800);
    const v = await measure();
    if (v.svg && !seenQ.has(v.q)) { seenQ.add(v.q); all.push(v); await board.screenshot({ path: OUT + "/gp-game-" + kind + (step ? "-" + step : "") + ".png" }); }
    else if (!v.svg && all.length && kind === "board") break;   // Jeopardy: no more tiles open
    else if (!v.svg) { all.push(v); await board.screenshot({ path: OUT + "/gp-game-" + kind + ".png" }); if (kind === "tiles") await A1.screenshot({ path: OUT + "/gp-game-tiles-remote.png" }); break; }
    if (kind === "board") { await board.locator("button:text-is('Done')").first().click().catch(() => {}); await sleep(1500); const bt = board.locator(".gtile:not(.used)").first(); if (await bt.count()) await bt.click().catch(() => {}); await sleep(1500); }
    if (kind === "race") { await A1.locator("button:has-text('Skip this question')").first().click().catch(() => {}); await sleep(1500); }
  }
  const bad = all.filter((v) => !(v.svg >= (v.kind === "nline" ? Math.min(450, 0.6 * v.box[0]) : 200) && v.inSvg && v.ch === 4 && v.inCh && v.textTop >= 0 && v.tf >= 22 && v.cf >= 20));
  gameRes.push(kind + ": " + all.length + " questions, " + all.map((v) => v.kind + " " + v.svg + "px text " + v.tf + "px choices " + v.cf + "px").join("; "));
  check(all.length >= (kind === "race" ? 9 : kind === "board" ? 5 : 1) && !bad.length, kind + ": the board draws the picture and all 4 choices inside the screen, words ≥ 22px (" + all.length + (all.length === 1 ? " question" : " question types") + ")" + (bad.length ? " " + JSON.stringify(bad[0]) : ""));
}
gameRes.forEach((x) => console.log("     " + x));
async function measure() {
  return board.evaluate(() => {
    const s = document.querySelector(".gqpic svg"); if (!s) return { svg: 0, gq: !!document.querySelector(".gq") };
    const b = s.getBoundingClientRect(), lis = [...document.querySelectorAll(".gqch li")], vis = (e) => { const r = e.getBoundingClientRect(); let p = e.parentElement; while (p) { const cs = getComputedStyle(p); if (cs.overflow !== "visible") { const pr = p.getBoundingClientRect(); if (r.bottom > pr.bottom + 1 || r.right > pr.right + 1 || r.top < pr.top - 1) return false; } p = p.parentElement; } return r.bottom <= innerHeight && r.right <= innerWidth; };
    const w = document.querySelector(".gqwrap"), wr = w.getBoundingClientRect(), qe = document.querySelector(".gqp");
    return { q: qe.textContent.slice(0, 60), kind: document.querySelector(".gqpic.wide") ? "nline" : "graph", svg: Math.round(b.width), inSvg: vis(s), ch: lis.length, inCh: lis.every(vis), tf: Math.round(parseFloat(getComputedStyle(qe).fontSize)), cf: lis.length ? Math.round(parseFloat(getComputedStyle(document.querySelector(".gqch")).fontSize)) : 0, box: [Math.round(wr.width), Math.round(wr.height)], textTop: Math.round(qe.getBoundingClientRect().top - wr.top) };
  });
}
const errs = logs.filter((l) => !/favicon|404|Failed to load resource|PERMISSION_DENIED|terminated/.test(l));
check(errs.length === 0, "no page errors" + (errs.length ? ": " + errs.slice(0, 5).join(" | ") : ""));
await browser.close();
if (fails.length) { console.log(fails.length + " FAILED"); process.exit(1); }
console.log("pictures in games e2e passed");
