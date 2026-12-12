// Dec 11 (Eddie: removed a name on Rosters, tapped Save rosters, and "Saving…" never went away). End to end on the
// Firebase emulators, made-up names only. Three saves:
//   A. Normal: remove a name, Save rosters → "Saved", and the server has the shorter list.
//   B. The save reaches the server but the page's connection stalls before the answer comes back (what happened to
//      Eddie: his names were on the server while the page still said Saving…). Fixed: "Saved" within about 15 s.
//   C. No connection at all: fixed page says "Not saved yet" with a note within about 15 s, then "Saved" once the
//      connection is back.
// The stall: requests on the SDK's Write/Listen channels are held (never answered); plain HTTPS reads still go through.
// Needs: firebase emulators (firestore 8080, auth 9099), the repo served at 127.0.0.1:5000, FIREBASE_SDK (firebase@12.1.0
// folder), PLAYWRIGHT (path to the playwright package). VP=1366x768 sets the screen; pictures go to <dir> with TAG in front.
// Run: firebase emulators:exec --only firestore,auth --project steers-class-board "node tools/rosters/save-e2e.mjs <dir>"
import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT);
const BASE = process.env.BASE || "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, OUT = process.argv[2] || "/tmp/rosters-e2e";
const [VW, VH] = (process.env.VP || "1366x768").split("x").map(Number), TAG = process.env.TAG || "";
const EMU = "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
fs.mkdirSync(OUT, { recursive: true });
const logs = [], fails = [], say = (m) => console.log("• " + m);
const check = (ok, m, info) => { console.log((ok ? "PASS " : "FAIL ") + m + (info ? " — " + info : "")); if (!ok) fails.push(m); };
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));

// the stall switch: "off" lets everything through; "down" holds every SDK channel request (and keeps write bodies)
let mode = "off"; const held = [], bodies = [];
await ctx.route(/127\.0\.0\.1:8080\/google\.firestore\.v1\.Firestore\/(Write|Listen)\/channel/, (r) => {
    if (mode === "off") return r.continue();
    const b = r.request().postData(); if (b) bodies.push(b);
    held.push(r);
});
const release = async () => { mode = "off"; const h = held.splice(0); for (const r of h) await r.abort("connectionreset").catch(() => {}); };

const p = await ctx.newPage(); p.on("pageerror", (e) => logs.push("pageerror: " + e.message));
const txt = async (s) => ((await p.textContent(s).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const unv = (v) => v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue ?? (v.nullValue !== undefined ? null : v.arrayValue ? (v.arrayValue.values || []).map(unv) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unv(x)])) : null));
const enc = (x) => typeof x === "number" ? { integerValue: String(x) } : typeof x === "string" ? { stringValue: x } : Array.isArray(x) ? { arrayValue: { values: x.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, v]) => [k, enc(v)])) } };

const email = "rost" + Date.now() + "@example.com";
await fetch(EMU + "/access?documentId=" + email, { method: "POST", headers: H, body: JSON.stringify({ fields: { email: { stringValue: email }, from: { stringValue: "added" } } }) });
await p.goto(BASE + "/__t.html?emu");
const names = { "1st": ["Ava R.", "Ben S.", "Cal T.", "Dee M.", "Eli P.", "Fay Q."], "2nd": ["Gus A.", "Hal B.", "Ivy C.", "Jo D."], "4th": ["Kai E.", "Lou F.", "Mo G."], "5th": ["Ned H.", "Ola I.", "Pat J.", "Quin K."], "6th": ["Rae L.", "Sam N.", "Tia O."] };
const uid = await p.evaluate(async ({ email, names }) => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const cr = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "rost" + Date.now(), email, email_verified: true, name: "Test Teacher" })));
    await F.setDoc(F.doc(db, "teacher/" + cr.user.uid + "/rosters/all"), { periods: names, at: 1 });
    return cr.user.uid;
}, { email, names });
const server = async () => unv({ mapValue: { fields: (await fetch(EMU + "/teacher/" + uid + "/rosters/all", { headers: H }).then((r) => r.json())).fields || {} } });

await p.goto(BASE + "/rosters.html?emu");
await p.waitForFunction(() => document.getElementById("status").textContent === "Live", null, { timeout: 30000 });
check((await p.inputValue("#r-1st")).split("\n").length === 6, "the page shows the 6 names in 1st period");
const removeLast = async (k) => { const v = (await p.inputValue("#r-" + k)).split("\n"); v.pop(); await p.fill("#r-" + k, v.join("\n")); return v.length; };
const shot = async (name) => { await p.$eval("#save", (b) => b.scrollIntoView({ block: "center" })); await p.waitForTimeout(150); await p.screenshot({ path: OUT + "/" + TAG + name + ".png" }); };
const waitStatus = async (re, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await txt("#status"))) return Date.now() - t0; await p.waitForTimeout(250); } return -1; };

// A. normal save
let n = await removeLast("1st"); await p.click("#save");
let took = await waitStatus(/^Saved/, 15000);
check(took >= 0, "A. a normal save says Saved", took + " ms");
check((await server()).periods["1st"].length === n, "A. the server has " + n + " names in 1st period");
await shot("1-normal-save");

// B. the save reaches the server, the answer never comes back
n = await removeLast("2nd"); mode = "down"; bodies.length = 0;
await p.click("#save");
let at = 0; for (let i = 0; i < 40 && !at; i++) { const m = bodies.map((b) => { try { return decodeURIComponent(b.replace(/\+/g, " ")); } catch { return b; } }).join("\n").match(/"at":\{"integerValue":"(\d+)"\}/); if (m) at = +m[1]; else await p.waitForTimeout(100); }
if (at) {   // it reached the server: put exactly that save there, as the server would have
    const periods = Object.fromEntries(await Promise.all(["1st", "2nd", "4th", "5th", "6th"].map(async (k) => [k, (await p.inputValue("#r-" + k)).split("\n").map((x) => x.trim()).filter(Boolean)])));
    await fetch(EMU + "/teacher/" + uid + "/rosters/all", { method: "PATCH", headers: H, body: JSON.stringify({ fields: enc({ periods, at }).mapValue.fields }) });
    say("B. the save reached the server (at " + at + "); its answer is held");
} else say("B. could not see the save go out (the write channel was closed): this run is a no-connection save");
took = await waitStatus(/^Saved/, 20000);
check(!!at && (await server()).at === at, "B. the server has this save");
check(took >= 0, "B. the page says Saved although the answer never came", took >= 0 ? took + " ms" : "still: " + (await txt("#status")) + " / " + (await txt("#saved")));
await shot("2-stalled-but-landed");
await release();
took = await waitStatus(/^Saved/, 60000); say("B. after the connection is back: " + (await txt("#status")));
await p.waitForTimeout(1500);

// C. no connection at all
n = await removeLast("4th"); mode = "down";
await p.click("#save");
await p.waitForTimeout(4000); await shot("3a-no-connection-4s");
took = await waitStatus(/^Not saved yet/, 20000);
check(took >= 0, "C. with no connection the page says Not saved yet", took >= 0 ? took + " ms" : "still: " + (await txt("#status")));
check(/can't reach the server/.test(await txt("#saved")), "C. the note says what to do");
check(!(await p.$eval("#save", (b) => b.disabled)), "C. Save rosters can be tapped again");
await shot("3b-no-connection");
await release();
took = await waitStatus(/^Saved/, 90000);
check(took >= 0, "C. once the connection is back it says Saved", took + " ms");
check((await server()).periods["4th"].length === n, "C. the server has " + n + " names in 4th period");
await shot("4-back-online-saved");

check(!logs.length, "no page errors", logs.join(" | "));
await browser.close();
console.log(fails.length ? "FAILED: " + fails.length : "ALL PASS");
process.exit(fails.length ? 1 : 0);
