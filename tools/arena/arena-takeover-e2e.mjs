// Live Arena, a second Remote carries on (Dec 24 2026). A class plays Number Merge while the Remote running the game goes away.
//   WAY=close   its tab is closed. The other Remote has to pick the game up by itself.
//   WAY=wifi    it loses the Wi-Fi, the other one takes over, and the Wi-Fi comes back.
//   WAY=blip    it loses the Wi-Fi for 9 seconds and nobody takes over: it has to carry on by itself.
//   WAY=reload  the Remote itself reloads.
//   WAY=tap     both are open and the teacher taps "Run it from this Remote instead" on the other one.
//   WAY=sleep   it is stopped dead (a Chromebook that fell asleep), then wakes up after the other Remote has taken over.
// Checks: how long it takes, that every student's points and right answers only ever go up (on what each student is sent, and on
// a real student's own page), that answers and swipes sent while nobody was refereeing still count, that only one Remote is
// running the game at the end, and that the game can still be ended and closed.
// Simulated students write what play.html writes, with the emulator's owner token.
// Needs what arena-e2e.mjs needs. Run: WAY=sleep node tools/arena/arena-takeover-e2e.mjs <shots dir>
import fs from "node:fs";
import assert from "node:assert/strict";
import { rt, rtj, patch, sleep, until, browser, ctx, logs, watch, names, solve, newDevice, REMOTE, pick, openRoom, joinKid, hostOf } from "./arena-kit.mjs";
import * as AC from "../../js/arenaCore.js";
const OUT = process.argv[2] || "./shots", WAY = process.env.WAY || "close", tag = "takeover " + WAY + ":"; fs.mkdirSync(OUT, { recursive: true });
const N = Math.min(12, names.length), t00 = Date.now(), at = () => ((Date.now() - t00) / 1000).toFixed(1) + " s";
const A = await ctx.newPage(); watch(A, "remote A"); await A.goto(REMOTE); await pick(A, "merge", "ffa");
const cB = await newDevice({ width: 1366, height: 768 }), B = await cB.newPage(); watch(B, "remote B"); await B.goto(REMOTE); await B.waitForSelector("#livePanel", { timeout: 60000 });
const code = await openRoom(A), say = (...x) => console.log(tag, at(), ...x);
const kid = await joinKid(code, 0); await kid.waitForSelector(".arlobby", { timeout: 30000 });
const sims = Array.from({ length: N - 1 }, (_, k) => ({ id: "simkid" + (k + 1), i: k + 1, an: 0, sent: 0, mvn: 0, hist: [], asked: 0, sc: 0, r: 0, mn: 0, down: [] }));
await Promise.all(sims.map((s) => patch("rooms/" + code + "/p/" + s.id, { at: Date.now(), ni: s.i })));
await until(async () => { const g = await hostOf(code); return g && Object.keys(g.players).length === N; }, 30000, "everyone in");
await A.click("#livePanel button:has-text('Start the game')"); await until(async () => (await hostOf(code)).status === "play", 15000, "play");
const hostId = async () => ((await rtj("rooms/" + code + "/s/_hb")) || {}).host, first = (await hostOf(code)).host;

let on = true, looking = true, waits = [], nks = 0;
/** What a student's page has: the newest update, never one from a Remote that has been replaced (js/play.js does the same). */
const viewOf = async (s) => { const v = await rtj("rooms/" + code + "/s/" + s.id); if (v && (+v.hk || 0) >= (s.hk || 0)) { s.hk = +v.hk || 0; s.v = v; } return s.v; };
/** What each student is sent, looked at 10 times a second: points, right answers and swipes heard never go down. */
const seen = (s, v) => { if (!v || v.status !== "play") return; ["sc", "r", "mn"].forEach((k) => { if (+v[k] < s[k]) s.down.push(k + " " + s[k] + " to " + v[k] + " at " + at()); s[k] = +v[k]; }); };
async function eyes(s) { while (looking) { seen(s, await viewOf(s)); await sleep(100); } }
async function play(s) {
  const mine = "rooms/" + code + "/p/" + s.id;
  while (on) {
    const v = await viewOf(s); if (!v || v.status !== "play" || !v.q) { await sleep(200); continue; }
    const n = ++s.an, t0 = Date.now(); await patch(mine, { at: Date.now(), a: { n, q: v.q.n, t: solve(v.q.t) } });
    let w = null; while (Date.now() - t0 < 40000) { w = await viewOf(s); if (w && w.fb && +w.fb.n === n) break; await sleep(100); }
    waits.push(Date.now() - t0); if (w.fb.nk) { nks++; continue; } s.asked++;
    for (let k = 0; k < 3; k++) { s.mvn++; s.hist = s.hist.concat([AC.encMove("merge", { d: "ldru"[(s.mvn) % 4] })]).slice(-AC.KEEP_MOVES); await patch(mine, { at: Date.now(), mv: { n: s.mvn, d: s.hist.join("") } }); await sleep(250); }
    await sleep(600 + Math.random() * 900);
  }
}
/** The real page: the student's own points on screen. */
const own = { best: 0, down: [] };
async function ownEyes() { while (looking) { const t = await kid.evaluate(() => { const e = document.querySelector("#arsc b, #arsc"); return e ? parseInt(e.textContent.replace(/\D/g, ""), 10) : null; }).catch(() => null); if (t != null) { if (t < own.best) own.down.push(own.best + " to " + t + " at " + at()); own.best = t; } await sleep(100); } }
async function ownPlay() { while (on) { try { await kid.waitForSelector("#arq .pq", { timeout: 3000 }); await kid.locator("#arq .pafield input:visible").first().fill(solve(await kid.textContent("#arq .pq"))); await kid.click("#arq .arsubmit", { timeout: 2000 }); for (const d of ["Slide left", "Slide down", "Slide right"]) { await sleep(250); await kid.click(".arctl button[aria-label='" + d + "']", { timeout: 2000 }); } } catch (e) {} await sleep(900); } }
const eye = [...sims.map(eyes), ownEyes()], all = [...sims.map(play), ownPlay()];

await sleep(7000); say("Remote A goes away.", sims.reduce((a, s) => a + s.r, 0), "right answers so far");
const cdp = await ctx.newCDPSession(A); const gone = Date.now();
if (WAY === "close") await A.close(); else if (WAY === "reload") await A.reload(); else if (WAY === "wifi" || WAY === "blip") await ctx.setOffline(true); else if (WAY === "tap") await B.click("#livePanel button:has-text('Run it from this Remote instead')"); else { await cdp.send("Debugger.enable"); await cdp.send("Debugger.pause"); }
const tk0 = (await hostOf(code)).tk, stays = WAY === "reload" || WAY === "blip", runs = stays ? A : B;
if (WAY === "blip") { const r0 = sims.reduce((a, s) => a + s.r, 0); await sleep(9000); say("right answers counted while it was off the Wi-Fi:", sims.reduce((a, s) => a + s.r, 0) - r0); await ctx.setOffline(false); } else
await until(async () => { const h = (await rtj("rooms/" + code + "/s/_hb")) || {}; return h.tk > tk0; }, 60000, "a Remote carries on"); const second = await hostId();
assert.equal(second === first, stays, "the right Remote is running it");
say(stays ? "Remote A" : "Remote B", "is running the game,", ((Date.now() - gone) / 1000).toFixed(1), "s after A went away");
const mark = sims.map((s) => s.r); await until(async () => sims.every((s, i) => s.r > mark[i]), 20000, "every student moves on again");
await B.screenshot({ path: OUT + "/takeover-" + WAY + "-B.png" });
const hosts = new Set(), stale = []; let aNote = "";
if (WAY === "sleep" || WAY === "wifi") {
  await sleep(3000); say("Remote A wakes up");
  const look = (async () => { const t = Date.now(); while (Date.now() - t < 9000) { const g = await hostOf(code), h = await hostId(); if (g) { hosts.add("copy by " + (g.host === second ? "B" : "A")); if (g.host !== second) stale.push(Date.now() - t); } if (h) hosts.add("check-in by " + (h === second ? "B" : "A")); await sleep(60); } })();
  if (WAY === "wifi") await ctx.setOffline(false); else { await cdp.send("Debugger.resume"); await cdp.send("Debugger.disable"); } await look;
  aNote = await A.evaluate(() => (document.querySelector("#livePanel") || document.body).textContent.replace(/\s+/g, " ").slice(0, 260)); await A.screenshot({ path: OUT + "/takeover-" + WAY + "-A-awake.png" });
} else await sleep(6000);
on = false; await Promise.all(all); await sleep(5000); looking = false; await Promise.all(eye);
const g = await hostOf(code), wrong = sims.filter((s) => g.players[s.id].r !== s.asked || g.players[s.id].mn !== s.mvn).map((s) => s.id + " right " + g.players[s.id].r + "/" + s.asked + " swipes " + g.players[s.id].mn + "/" + s.mvn);
const downs = sims.flatMap((s) => s.down.map((d) => s.id + ": " + d));
say("longest wait for an answer:", (Math.max(...waits) / 1000).toFixed(1), "s · answers told \"already moved on\":", nks);
say("went down on what students are sent:", downs.length, downs.slice(0, 6).join(" | "));
say("went down on the real page:", own.down.length, own.down.slice(0, 4).join(" | "), "· its points now:", own.best);
say("counts match for", sims.length - wrong.length, "of", sims.length, wrong.slice(0, 5).join(" | "));
if (hosts.size) say("who saved after A woke:", [...hosts].join(", "), stale.length ? "(A's copy was there from " + stale[0] + " to " + stale[stale.length - 1] + " ms)" : "", "· A says:", aNote);
await runs.click("#livePanel button:has-text('End the game')"); await runs.click("#livePanel button:has-text('Tap again to end')"); await until(async () => (await hostOf(code)).status === "done", 20000, "game over");
await runs.click("#livePanel button:has-text('Close the room')"); await runs.click("#livePanel button:has-text('Tap again to close')"); await until(async () => (await rt("rooms/" + code)) === null, 20000, "room closed");
if (logs.length) console.log(logs.slice(0, 8).join("\n"));
await browser.close();
assert.equal(logs.length, 0, "no page errors"); assert.equal(downs.length + own.down.length, 0, "nothing went down"); assert.equal(wrong.length, 0, "every answer and swipe counted once");
assert.ok(own.best > 0, "the real page's points were read"); assert.ok(![...hosts].some((h) => / A$/.test(h)), "Remote A saves nothing after it wakes"); assert.equal(g.host, second, "one Remote runs the game"); assert.equal(nks, 0, "no answer was turned away");
console.log(tag, "passed");
