// Live Arena browser tests: what they share (Dec 24 2026). One made-up teacher for each run, with a class of made-up first
// names and one question set, so runs can go side by side without wiping each other's data. Needs the Firebase emulators
// (auth 9099, firestore 8080, database 9000) and the site on http://127.0.0.1:5000, the same as arena-e2e.mjs.
// Used by arena-load-e2e.mjs, arena-tap-e2e.mjs and arena-takeover-e2e.mjs.
import assert from "node:assert/strict";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
export const BASE = process.env.BASE || "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", KIDS = +(process.env.KIDS || 25);
export const RTDB = "http://127.0.0.1:9000", NS = "?ns=steers-class-board-default-rtdb", OWN = { Authorization: "Bearer owner" };
export const rt = async (path) => (await fetch(RTDB + "/" + path + ".json" + NS, { headers: OWN })).json();
export const rtj = async (path) => { const v = await rt(path); return v && v.j ? JSON.parse(v.j) : null; };
export const patch = (path, body) => fetch(RTDB + "/" + path + ".json" + NS, { method: "PATCH", headers: Object.assign({ "Content-Type": "application/json" }, OWN), body: JSON.stringify(body) });
const WHO = "teach-" + Date.now() + "-" + process.pid;   // a teacher of its own, so runs can go side by side
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (fn, ms, what) => { const t = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) throw new Error("timed out: " + what); await sleep(300); } };
export const pct = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
export const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
export const prep = async (c) => {
  await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
};
export const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await prep(ctx);
export const logs = [];
export const watch = (pg, t) => { pg.on("pageerror", (e) => logs.push(t + " PAGEERROR " + e.message)); };
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=" + WHO + "@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});
const FIRST = ["Ava", "Ben", "Cal", "Dee", "Eli", "Fay", "Gus", "Hal", "Ivy", "Jo", "Kai", "Lea", "Max", "Nia", "Oz", "Pia", "Quin", "Rae", "Sam", "Tia", "Uma", "Vic", "Wes", "Xan", "Yara", "Zed", "Abe", "Bea", "Cy", "Dot"];
export const names = FIRST.slice(0, KIDS).map((n, i) => n + " " + "RTMKPSLBCDFGHJNVWZQXYAEOUI"[i] + ".");
const clues = Array.from({ length: 30 }, (_, i) => ({ q: "What is " + (i + 2) + " + " + (i * 3 + 1) + "?", a: String(i + 2 + i * 3 + 1) }));
const t0 = await ctx.newPage(); watch(t0, "seed");
await t0.goto(BASE + "/__t.html?emu&pack=calera");
export const signIn = (pg) => pg.evaluate(async (who) => {
  const { auth } = await import("/js/firebase.js"), A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js");
  await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: who, email: who + "@example.com", email_verified: true, name: "Test Teacher" })));
}, WHO);
export const uid = await t0.evaluate(async ({ names, clues, who }) => {
  const { auth, db } = await import("/js/firebase.js");
  const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
  const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: who, email: who + "@example.com", email_verified: true, name: "Test Teacher" })));
  const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
  await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
  await F.setDoc(d("games/room"), { v: 1, status: "none", at: Date.now() });
  await F.setDoc(d("rosters/all"), { periods: { "1st": names }, at: Date.now() });
  await F.setDoc(d("games/s_vt1"), { title: "Bot Review", cats: [{ n: "Adding", clues }], at: Date.now() });
  await F.setDoc(d("games/index"), { sets: [{ id: "vt1", title: "Bot Review", cats: 1, clues: clues.length, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  return u;
}, { names, clues, who: WHO });
await t0.close();
assert.ok((await fetch(RTDB + "/hosts/" + uid + ".json" + NS, { method: "PUT", headers: OWN, body: "true" })).ok, "seed the host");
export const solve = (t) => { const m = /What is (\d+) \+ (\d+)/.exec(t || ""); return m ? String(+m[1] + +m[2]) : "0"; };
export const ptr = async () => {
  const r = await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/teacher/" + uid + "/games/arena", { headers: { Authorization: "Bearer owner" } });
  if (!r.ok) return null; const j = await r.json(); return j.fields ? Object.fromEntries(Object.entries(j.fields).map(([k, v]) => [k, v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.booleanValue)])) : null;
};
/** A signed-in browser of its own, like a second computer. */
export async function newDevice(viewport) {
  const c = await browser.newContext({ viewport }); await prep(c);
  const p = await c.newPage(); await p.goto(BASE + "/__t.html?emu&pack=calera"); await signIn(p); await sleep(800); await p.close(); return c;
}
const GN = { drop: "Block Drop", merge: "Number Merge", grid: "Safe Grid" }, FN = { ffa: "Free-for-All", duel: "1v1", teams: "Teams" };
export const REMOTE = BASE + "/remote.html?emu&screen=live&period=1st&vset=vt1";
/** Pick the game on a Remote that is open on the Student Game screen. */
export async function pick(R, game, fmt) {
  await R.waitForSelector("#livePanel", { timeout: 60000 }); await R.click("#livePanel .vrgamesw button:has-text('Live Arena')"); await R.waitForSelector("#livePanel .argamesw", { timeout: 30000 });
  await R.click("#livePanel .argamesw button:has-text('" + GN[game] + "')"); await R.click("#livePanel .arfmtsw button:has-text('" + FN[fmt] + "')");
  await R.waitForSelector("#livePanel button:has-text('Open the room'):not([disabled])", { timeout: 30000 });
}
/** Open the room; its code. */
export async function openRoom(R) {
  await R.click("#livePanel button:has-text('Open the room')"); await R.waitForSelector("#livePanel button:has-text('Start the game')", { timeout: 30000 });
  return (await until(ptr, 15000, "the pointer")).code;
}
/** A real student on play.html, joined as names[i]. */
export async function joinKid(code, i, tag) {
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await prep(c);
  const pg = await c.newPage(); watch(pg, tag || "kid" + i); await pg.goto(BASE + "/play.html?emu&code=" + code);
  await pg.waitForSelector(".pname", { timeout: 30000 }); await pg.locator(".pname").nth(i).click(); await pg.click("button:has-text('Join the game')"); return pg;
}
export const hostOf = (code) => rtj("rooms/" + code + "/s/_host");
