// Live Arena, Safe Grid Teams: a tap that is under way when a teammate's move arrives still counts (Dec 24 2026).
// A real student presses a square on play.html; while the finger is down, a teammate's flag comes in and the shared grid
// is drawn again; then the finger lifts. Before Dec 24 the page built all 64 squares again on every update, so the tap was lost.
// Needs what arena-e2e.mjs needs. Run: node tools/arena/arena-tap-e2e.mjs
process.env.KIDS = process.env.KIDS || "4";
import assert from "node:assert/strict";
const { rt, rtj, patch, sleep, until, browser, ctx, logs, watch, solve, REMOTE, pick, openRoom, joinKid, hostOf } = await import("./arena-kit.mjs");
const AC = await import("../../js/arenaCore.js");
const R = await ctx.newPage(); watch(R, "remote"); await R.goto(REMOTE); await pick(R, "grid", "teams");
const code = await openRoom(R), kid = await joinKid(code, 0); await kid.waitForSelector(".arlobby", { timeout: 30000 });
await Promise.all([1, 2, 3].map((i) => patch("rooms/" + code + "/p/simkid" + i, { at: Date.now(), ni: i })));
await until(async () => { const g = await hostOf(code); return g && Object.keys(g.players).length === 4; }, 20000, "everyone in");
await R.click("#livePanel button:has-text('Start the game')"); await until(async () => (await hostOf(code)).status === "play", 15000, "play");
const g = await hostOf(code), me = Object.keys(g.players).find((x) => !/^simkid/.test(x)), mate = Object.keys(g.players).find((x) => x !== me && g.players[x].tm === g.players[me].tm); assert.ok(mate, "a teammate");
let n = 0, hist = []; const flags = new Set();
/** The teammate puts a flag on, or takes it off (flags are free). */
async function mateFlags(i) { n++; hist = hist.concat([AC.encMove("grid", { a: "f", i })]).slice(-AC.KEEP_MOVES); if (flags.has(i)) flags.delete(i); else flags.add(i); await patch("rooms/" + code + "/p/" + mate, { at: Date.now(), mv: { n, d: hist.join("") } }); }
let taps = 0, heard = 0, slow = 0;
for (let turn = 0; turn < 6; turn++) {
  await kid.waitForSelector("#arq .pq", { timeout: 10000 }); const q = await kid.textContent("#arq .pq"), had = await kid.evaluate(() => parseInt(document.getElementById("artk").textContent, 10) || 0);
  await kid.locator("#arq .pafield input:visible").first().fill(solve(q)); await kid.click("#arq .arsubmit");
  await kid.waitForFunction((had) => (parseInt(document.getElementById("artk").textContent, 10) || 0) > had, had, { timeout: 10000 });
  await kid.locator("#arboard").scrollIntoViewIfNeeded();
  // a covered square for the student, and another for the teammate's flag
  const [mine, theirs] = await kid.evaluate(() => { const c = [...document.querySelectorAll("#arboard .cv:not(.dig)")]; return [+c[0].dataset.i, +c[c.length - 1].dataset.i]; });
  const box = await kid.locator('#arboard [data-i="' + mine + '"]').boundingBox(), tk = await kid.evaluate(() => parseInt(document.getElementById("artk").textContent, 10));
  await kid.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const send = mateFlags(theirs), t0 = Date.now(); await kid.mouse.down();
  await kid.waitForSelector('#arboard [data-i="' + theirs + '"].fl', { timeout: 5000 }); await kid.mouse.up(); await send;
  if (Date.now() - t0 > 430) { slow++; await sleep(300); await mateFlags(theirs); await sleep(500); continue; }   // held that long, it is a flag, not a tap
  taps++; if (await kid.waitForFunction((tk) => (parseInt(document.getElementById("artk").textContent, 10) || 0) < tk, tk, { timeout: 1500 }).then(() => true, () => false)) heard++;
  await sleep(500);
}
console.log("tap: taps with a teammate's move in the middle:", taps, "· heard:", heard, slow ? "· too slow to count: " + slow : "");
if (logs.length) console.log(logs.slice(0, 5).join("\n"));
await browser.close();
assert.ok(taps >= 3, "enough taps to tell"); assert.equal(heard, taps, "every tap counted"); assert.equal(logs.length, 0, "no page errors");
console.log("tap: passed");
