// The class map (Plane explorer Phase 4, Dec 16; Eddie: "yes, build 4a and 4b"). Against the Firebase emulators with the
// real rules: the Remote starts live notes, turns on Plane explorer, picks Find it and taps the panel's Send. Three
// follow.html students get a blank plane with Send my point; the plane never says where their own tap is. They tap and
// send (one save each). The Remote shows the answers; tapping Answers puts the class map on the projected board with no
// names and no labels; "Show which answer is right" adds the green ring and the slips by name. Then the same for Number
// line zoom: a dot plot, within one small tick shaded green, and √(the square below / above) named.
// Needs the repo served at 127.0.0.1:5000 and the emulators (firestore, auth). Run under:
//   firebase emulators:exec --only firestore,auth,database --project steers-class-board "node tools/notes/classmap-e2e.mjs <shots dir>"
import fs from "node:fs";
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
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
const wipe = () => fetch("http://127.0.0.1:8080/emulator/v1/projects/steers-class-board/databases/(default)/documents", { method: "DELETE" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("PASS " + m); };
const MINUS = "−", num = (v) => (v < 0 ? MINUS : "") + String(Math.abs(v)), pt = (p) => "(" + num(p[0]) + ", " + num(p[1]) + ")";
fs.mkdirSync(OUT, { recursive: true });
await wipe();
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const route = async (c) => {
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
};
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await route(ctx);
const logs = [];
const watch = (pg, tag) => { pg.on("pageerror", (e) => logs.push(tag + " PAGEERROR " + e.message)); pg.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) logs.push(tag + " " + m.text()); }); };
/* Saves: every write the Firestore SDK sends from a page (one entry per document written), counted from its network calls */
const writes = new Map();
const countWrites = (pg, tag) => pg.on("request", (rq) => {
  if (rq.method() !== "POST" || !/Firestore\/Write\/channel/.test(rq.url())) return;
  const body = decodeURIComponent((rq.postData() || "").replace(/\+/g, " ")), k = (body.match(/"update":/g) || []).length + (body.match(/"delete":/g) || []).length;
  if (k) writes.set(tag, (writes.get(tag) || 0) + k);
});
await fetch(EMU + "/access?documentId=teacher@example.com", { method: "POST", headers: H, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const names = ["Ava R.", "Ben T.", "Cal M."];
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
const uid = await t0.evaluate(async ({ names }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachcm", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  return u;
}, { names });
await t0.close();
const seed = (s) => { let t = s >>> 0; Math.random = () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const R = await ctx.newPage(); watch(R, "remote"); countWrites(R, "remote");
await R.addInitScript(seed, +(process.env.SEED || 7));
await R.goto(BASE + "/remote.html?emu&screen=blank&period=1st");
await R.waitForSelector("#notesOpen", { state: "attached", timeout: 30000 }); await sleep(2000);
// the projected board, in the same signed-in browser
const B = await ctx.newPage(); watch(B, "board");
await B.setViewportSize({ width: 1600, height: 900 });
await B.goto(BASE + "/board.html?emu&period=1st"); await sleep(3000);
await R.bringToFront();
/* ---------- Plane explorer on, Find it ---------- */
const sw = R.locator(".psw[data-k=plane]");
if (!(await sw.isVisible().catch(() => false))) { for (const t of ["#rtab-board", "#rtab-tools", "#rtab-panels"]) if (await R.locator(t).isVisible().catch(() => false)) { await R.click(t); await sleep(400); if (await sw.isVisible().catch(() => false)) break; } }
await sw.click(); await R.waitForSelector(".card.tool-plane .pl-svg", { timeout: 15000 }); await sleep(600);
await R.click(".card.tool-plane .mt-b:has-text('Find it')"); await sleep(900);
const findTxt = (await R.textContent(".card.tool-plane .pl-big")).trim();
const tm = findTxt.replace(/−/g, "-").match(/\((-?[\d.]+), (-?[\d.]+)\)/); ok(!!tm, "the plane is in Find it: " + findTxt);
const T = [+tm[1], +tm[2]];
ok(await R.locator(".card.tool-plane .sendbtn").count() === 1, "the plane panel has a Send button");
// starting live notes from the panel's Send (the Remote opens it for this period)
await R.click(".card.tool-plane .sendbtn"); await sleep(2500);
let notes = null; for (let i = 0; i < 30; i++) { notes = await get("teacher/" + uid + "/games/notes"); if (notes && notes.code && notes.ci) break; await sleep(500); }
const code = notes.code; console.log("code", code, "target", pt(T));
ok(notes.ci && notes.ci.cm === "pt" && notes.ci.q === "Tap " + pt(T) && notes.ci.a === pt(T) && notes.ci.tool === "plane", "the Remote's check-in: " + notes.ci.q + ", key " + notes.ci.a);
ok(notes.ci.work === false && notes.ci.tell === "close", "no work pad, and results wait until it closes");
const room = await get("rooms/" + code);
ok(room.ci && room.ci.cm === "pt" && room.ci.q === "Tap " + pt(T) && !("a" in room.ci), "the room students read: the question and cm, never a key field");
const ts = JSON.parse(room.ci.ts);
ok(ts.bl === 1 && ts.t === null && ts.a === null && ts.pins.length === 0, "the blank copy holds no point: " + room.ci.ts);
/* ---------- three Chromebooks ---------- */
const kidPage = async (i) => {
  const kc = await browser.newContext({ viewport: { width: 1366, height: 657 } }); await route(kc);
  const k = await kc.newPage(); watch(k, "kid" + i); countWrites(k, "kid" + i);
  await k.goto(BASE + "/follow.html?emu&code=" + code);
  await k.waitForSelector(".pname", { timeout: 30000 }); await k.locator(".pname").nth(i).click();
  await k.waitForSelector("#pthost .pl-svg", { timeout: 30000 }); await sleep(600); return k;
};
const kids = [await kidPage(0), await kidPage(1), await kidPage(2)];
const k0 = kids[0];
ok((await k0.textContent(".lnptask")).trim() === "Tap " + pt(T), "the Chromebook asks: Tap " + pt(T));
ok(await k0.locator("#goBtn").isDisabled() && (await k0.textContent("#goBtn")).trim() === "Tap the grid first", "Send waits for a tap");
ok(await k0.locator("#pthost .mt-b:visible").count() === 0, "no Explore, Find it, Next point or any other control on the blank copy");
ok(await k0.locator("#pthost .pl-facts:visible, #pthost .pl-where:visible, #pthost .pl-big:visible").count() === 0, "no facts, no where box, no big line");
await k0.screenshot({ path: OUT + "/1-chromebook-blank.png" });
const tap = async (p, x, y) => { const b = await (await p.$("#pthost .pl-svg")).boundingBox(), k = b.width / 330; await p.mouse.click(b.x + (x + 11) * 15 * k, b.y + (11 - y) * 15 * k); await sleep(300); };
const swapped = [T[1], T[0]], both = T[0] && T[1] && !(T[1] === -T[0]), flipped = both ? [-T[0], -T[1]] : [T[0] + 1, T[1]];   // (5, −5): flipped is swapped
const taps = [T, swapped, flipped];
for (let i = 0; i < 3; i++) {
  const k = kids[i]; await tap(k, ...taps[i]);
  const txt = await k.textContent("main");
  ok(!txt.includes(pt(taps[i])) || pt(taps[i]) === pt(T), "kid " + i + ": the page never shows where the tap is (" + pt(taps[i]) + ")");
  ok(await k.locator("#pthost .pl-lab").count() === 0 && await k.locator("#pthost .pl-mine").count() === 1, "kid " + i + ": one unlabelled point");
  ok((await k.textContent("#goBtn")).trim() === "Send my point" && !(await k.locator("#goBtn").isDisabled()), "kid " + i + ": Send my point is ready");
}
await kids[1].screenshot({ path: OUT + "/2-chromebook-tapped.png" });
// a second tap moves the point (still one point)
await tap(kids[1], 0, 0); await tap(kids[1], ...swapped);
ok(await kids[1].locator("#pthost .pl-mine").count() === 1, "a tap elsewhere moves the point, it doesn't add one");
const before = new Map(writes);
for (let i = 0; i < 3; i++) await kids[i].click("#goBtn");
for (let i = 0; i < 3; i++) await kids[i].waitForSelector(".lnresult h1:has-text('Sent!')", { timeout: 20000 });
await sleep(2500);
for (let i = 0; i < 3; i++) {
  const sent = (await kids[i].locator(`text=${pt(taps[i])}`).count());
  ok(sent === 0 || i === 0, "kid " + i + ": Sent! keeps the point to itself until the check-in closes");
}
ok((await kids[1].textContent(".lnresult")).includes("Move my point"), "Sent! offers Move my point");
await kids[1].screenshot({ path: OUT + "/3-chromebook-sent.png" });
const kidSaves = [0, 1, 2].map((i) => (writes.get("kid" + i) || 0) - (before.get("kid" + i) || 0));
console.log("saves per student for one point:", kidSaves.join(", "), "| Remote saves while 3 answers came in:", (writes.get("remote") || 0) - (before.get("remote") || 0));
ok(kidSaves.every((x) => x === 1), "one save per student");
notes = await get("teacher/" + uid + "/games/notes");
const res = Object.values(notes.ci.res).map((r) => [r.y, r.ok]).sort();
console.log("Remote results:", JSON.stringify(res));
ok(res.length === 3 && res.filter((r) => r[1] === true).length === 1 && res.some((r) => r[0] === pt(T) && r[1] === true), "the Remote checks each point against the key");
/* ---------- the board: Answers ---------- */
await R.bringToFront();
if (!(await R.locator("#notesPanel").isVisible().catch(() => false))) { await R.click("#notesOpen"); await sleep(400); }
await R.click("#notesPanel .lnsegb:has-text('Answers')"); await sleep(2500);
await B.bringToFront(); await sleep(1500);
await B.waitForSelector(".lncmap", { timeout: 15000 });
const boardTxt = await B.textContent(".lncmap");
ok(names.every((nm) => !boardTxt.includes(nm.split(" ")[0])), "no names on the board's class map");
ok(await B.locator(".lncmap .lncm-d").count() === 3, "three dots on the map");
ok(await B.locator(".lncmap .lncm-ring").count() === 0 && await B.locator(".lncmap .lncm-tag").count() === 0 && await B.locator(".lncmap .lncm-spot.right, .lncmap .lncm-spot.wrong").count() === 0, "no ring, no colours, no slips until the right answer is shown");
ok(boardTxt.includes("Tap " + pt(T)) && boardTxt.includes("Which one is right?"), "the question and the prompt to argue");
await sleep(2200); await B.screenshot({ path: OUT + "/4-board-class-map.png" });
/* ---------- Show which is right ---------- */
await R.bringToFront();
await R.locator("#notesPanel label.gpchk:has-text('Show which answer is right') input").check(); await sleep(2500);
await B.bringToFront(); await sleep(1500);
ok(await B.locator(".lncmap .lncm-ring").count() === 1, "the green ring around " + pt(T));
// no label covers another (real text sizes from the page), and no wrong dot sits inside the green ring
const OVERLAPS = () => {
    const svg = document.querySelector(".lncmap svg"), bad = [];
    if (!svg) return ["no class map"];
    const skip = ["lncm-tk", "lncm-tl", "lncm-axl", "lncm-scale"], ts = [...svg.querySelectorAll("text")].filter((t) => !skip.some((c) => t.classList.contains(c))), bb = ts.map((t) => t.getBBox());
    for (let i = 0; i < bb.length; i++) for (let j = i + 1; j < bb.length; j++) {
        const a = bb[i], b = bb[j], ov = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
        if (ov > 0.05 * Math.min(a.width * a.height, b.width * b.height)) bad.push(ts[i].textContent + " / " + ts[j].textContent);
    }
    const ring = svg.querySelector(".lncm-ring");
    if (ring) { const cx = +ring.getAttribute("cx"), cy = +ring.getAttribute("cy"), r = +ring.getAttribute("r");
        svg.querySelectorAll(".lncm-spot.wrong circle").forEach((c) => { if (Math.hypot(+c.getAttribute("cx") - cx, +c.getAttribute("cy") - cy) < r) bad.push("a wrong dot inside the ring"); }); }
    return bad;
};
const tags = await B.$$eval(".lncmap .lncm-tag", (l) => l.map((e) => e.textContent));
const over1 = await B.evaluate(OVERLAPS); ok(!over1.length, "the plane's labels don't cover each other and the ring holds only right dots" + (over1.length ? ": " + over1.join("; ") : ""));
console.log("slips on the board:", tags.join(" | "));
ok(T[0] === T[1] || tags.includes(T[1] === -T[0] ? "x and y swapped, or both signs flipped" : "x and y swapped"), "x and y swapped is named");
ok(both ? tags.includes("both signs flipped") : true, "both signs flipped is named");
ok(await B.locator(".lncmap .lncm-spot.right .lncm-d").count() === 1 && await B.locator(".lncmap .lncm-spot.wrong .lncm-d").count() === 2, "one green dot, two pink");
await B.screenshot({ path: OUT + "/5-board-class-map-shown.png" });
/* ---------- Number line zoom ---------- */
await R.bringToFront();
const swn = R.locator(".psw[data-k=nlz]"); await swn.click(); await R.waitForSelector(".card.tool-nlz .nz-svg", { timeout: 15000 }); await sleep(600);
await R.click(".card.tool-nlz .mt-b:has-text('Find it')"); await sleep(900);
await R.click(".card.tool-nlz .sendbtn"); await sleep(2500);
for (let i = 0; i < 30; i++) { notes = await get("teacher/" + uid + "/games/notes"); if (notes.ci && notes.ci.cm === "nz") break; await sleep(500); }
ok(notes.ci.cm === "nz" && notes.ci.nz && notes.ci.nz.m === 1000 && notes.ci.q === "Tap " + notes.ci.a, "the number line check-in: " + notes.ci.q + " (small tick 0.1)");
const room2 = await get("rooms/" + code), ts2 = JSON.parse(room2.ci.ts);
ok(!("nz" in room2.ci) && !("a" in room2.ci) && ts2.bl === 1 && ts2.set === "off" && ts2.t === null, "the room holds no key and the blank line no number or landmarks");
const tid = notes.ci.nz.t, rootN = /^(-?)r(\d+)$/.exec(tid), A0 = ts2.k * 10000, B0 = A0 + 100000;
const val = { pi: Math.PI, "-pi": -Math.PI }[tid] || (rootN ? (rootN[1] ? -1 : 1) * Math.sqrt(+rootN[2]) : null);
console.log("number:", tid, notes.ci.a, "view", A0 / 1e4, "to", B0 / 1e4);
for (const k of kids) await k.waitForSelector("#pthost .nz-svg", { timeout: 20000 });
await sleep(800);
const tapLine = async (p, v) => { const b = await (await p.$("#pthost .nz-svg")).boundingBox(), kx = b.width / 360, ky = b.height / 172; await p.mouse.click(b.x + (20 + (v - A0) / (B0 - A0) * 320) * kx, b.y + 116 * ky); await sleep(300); };
// kid 0 near the number, kid 1 on the whole number below, kid 2 on the one above
const near = Math.round((val || 1) * 10) / 10, lo = Math.floor(val || 1), hi = lo + 1;
const vals = [near, lo, hi];
for (let i = 0; i < 3; i++) {
  await tapLine(kids[i], vals[i] * 10000);
  // the page's words, leaving out the line's own axis numbers (the tap's label would be an .nz-lab, counted below)
  // (the question and the check-in number above it can hold the same digits, so only the tool and the note are read)
  const txt = await kids[i].evaluate(() => { const out = [], w = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) { const e = t.parentElement; if (e && !e.closest("svg") && !e.closest(".lnpthead") && e.checkVisibility()) out.push(t.textContent); } return out.join(" "); });
  ok(await kids[i].locator("#pthost .pl-mine").count() === 1 && await kids[i].locator("#pthost .nz-lab").count() === 0 && await kids[i].locator("#pthost .nz-land").count() === 0, "kid " + i + ": one unlabelled point, no landmarks");
  ok(!new RegExp("(^|[^\\d.])" + String(vals[i]).replace(".", "\\.") + "([^\\d.]|$)").test(txt), "kid " + i + ": the number for the tap is nowhere on the page (" + vals[i] + "): " + txt.replace(/\s+/g, " ").slice(0, 300));
}
await kids[1].screenshot({ path: OUT + "/6-chromebook-line.png" });
for (let i = 0; i < 3; i++) await kids[i].click("#goBtn");
for (let i = 0; i < 3; i++) await kids[i].waitForSelector(".lnresult h1:has-text('Sent!')", { timeout: 20000 });
await sleep(2500);
notes = await get("teacher/" + uid + "/games/notes");
const res2 = Object.values(notes.ci.res).map((r) => [r.y, r.ok]).sort();
console.log("Remote results:", JSON.stringify(res2));
ok(res2.some((r) => r[0] === String(near).replace("-", "−") && r[1] === true), "a tap within one small tick is right (" + near + ")");
await R.bringToFront();
if (!(await R.locator("#notesPanel").isVisible().catch(() => false))) { await R.click("#notesOpen"); await sleep(400); }
await R.click("#notesPanel .lnsegb:has-text('Answers')"); await sleep(2500);
await B.bringToFront(); await sleep(2500);
ok(await B.locator(".lncmap .lncmstage.line").count() === 1 && await B.locator(".lncmap .lncm-d").count() === 3, "the dot plot on the board, three dots");
ok(await B.locator(".lncmap .lncm-zone").count() === 0 && await B.locator(".lncmap .lncmwhy").count() === 0, "no green band and no notes on the rows before the right answer is shown");
await B.screenshot({ path: OUT + "/7-board-dot-plot.png" });
await R.bringToFront();
await R.locator("#notesPanel label.gpchk:has-text('Show which answer is right') input").check(); await sleep(2500);
await B.bringToFront(); await sleep(1500);
ok(await B.locator(".lncmap .lncm-zone").count() === 1, "within one small tick shaded green");
const okNotes = await B.$$eval(".lncmap .lngbrow.right .lncmwhy.ok", (l) => l.map((e) => e.textContent));
ok(okNotes.length === await B.locator(".lncmap .lngbrow.right").count() && okNotes.length >= 1 && okNotes.every((x) => x === "within one small tick"), "each right row says \"within one small tick\" on its own line (" + okNotes.length + ")");
const tags2 = await B.$$eval(".lncmap .lncm-tag", (l) => l.map((e) => e.textContent));
console.log("slips on the line:", tags2.join(" | "));
const sg = val < 0 ? "−" : "";
// a whole number within one small tick (0.1) of the number is right, so it gets no slip (√35 ≈ 5.916: 6 is right)
const want = rootN && Math.sqrt(+rootN[2]) % 1 ? [lo, hi].filter((v) => Math.abs(v - val) > 0.1 + 1e-9).map((v) => sg + "√" + v * v) : [];
const wantNot = rootN ? [lo, hi].filter((v) => Math.abs(v - val) <= 0.1).map((v) => sg + "√" + v * v) : [];
ok(want.every((x) => tags2.includes(x)) && wantNot.every((x) => !tags2.includes(x)), "named on their stacks: " + (want.join(", ") || "none") + (wantNot.length ? "; right, so not named: " + wantNot.join(", ") : ""));
const over2 = await B.evaluate(OVERLAPS); ok(!over2.length, "the dot plot's labels don't cover each other" + (over2.length ? ": " + over2.join("; ") : ""));
await B.screenshot({ path: OUT + "/8-board-dot-plot-shown.png" });
console.log(logs.length ? "LOGS:\n" + logs.join("\n") : "no page errors");
ok(!logs.some((l) => /PAGEERROR/.test(l)), "no page errors");
console.log("classmap-e2e: " + n + " checks passed");
await browser.close();
