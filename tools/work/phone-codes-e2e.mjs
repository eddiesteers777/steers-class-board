// Scan with my phone, papers with codes: node tools/work/phone-codes-e2e.mjs <shots> (run tools/work/tag-e2e.mjs first, same <shots>).
// Chrome's fake camera shows Ava's study guide page 1 and page 2, Ben's page 1 upside down (the same worksheet as Ava's), then
// Cy's quiz. After one tap ("Scan papers with codes") all four must take themselves and file under the right student,
// assignment and day, the upside-down one turned the right way up. ?demo, made-up names, nothing saved anywhere.
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict"; import { execFileSync } from "node:child_process";
const OUT = path.resolve(process.argv[2] || "./shots"), T = JSON.parse(fs.readFileSync(path.join(OUT, "tagged.json"), "utf8"));
const vid = path.join(OUT, "video"); if (!fs.existsSync(vid + "/pages.mjpeg")) execFileSync("python3", ["-I", "tools/work/make_codes_video.py", OUT, vid]);
const b = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-video-capture=" + vid + "/pages.mjpeg"] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ["camera"], isMobile: true, hasTouch: true }), errs = [];
const t = await c.newPage(); t.on("pageerror", (e) => errs.push(e.message));
await t.goto("http://127.0.0.1:5000/work.html?demo"); await t.waitForTimeout(1500);
await t.evaluate(async ([runs, per, names]) => { const S = await import("/js/localStore.js?v=57"); await S.save("work/tags", { runs }); await S.save("rosters/all", { periods: { [per]: names } }); }, [T.runs, T.per, T.names]);
await t.$eval("[data-v=phone]", (x) => x.click()); await t.waitForSelector("#psCoded", { timeout: 10000 }); await t.waitForTimeout(300);
await t.screenshot({ path: OUT + "/phone-codes-1.png" });
await t.click("#psCoded");
const seen = []; let last = "";
for (const end = Date.now() + 60000; Date.now() < end && seen.length < 4;) {
    const s = await t.evaluate(() => { const u = document.querySelector("#phoneBody .ps-undo span"), h = document.querySelector("#phoneBody .ps-pick h3"); return (u && u.textContent) || (h ? "ASK: " + h.textContent : ""); });
    if (s && s !== last) { last = s; seen.push(s); console.log("  ", s); if (seen.length === 2) await t.screenshot({ path: OUT + "/phone-codes-2.png" }); if (/^ASK/.test(s)) await t.screenshot({ path: OUT + "/phone-codes-ask.png" }); }
    await t.waitForTimeout(150);
}
assert.deepEqual(seen.map((s) => s.replace(/: .*, page/, " page")), ["Saved Ava R. page 1.", "Saved Ava R. page 2.", "Saved Ben T. page 1.", "Saved Cy L. page 1."]);
const sets = await t.evaluate(async () => { const S = await import("/js/localStore.js?v=57"), get = (p) => new Promise((ok) => S.watch(p, (s) => ok(s.data))); const ix = await get("work/index"), out = []; for (const m of ix.sets) out.push(await get("work/s_" + m.id)); return out.map((s) => ({ title: s.title, period: s.period, date: s.date, who: s.pages.map((p) => p.s) })); });
console.log(JSON.stringify(sets)); assert.equal(sets.length, 2);
assert.deepEqual(sets.find((s) => /Study/.test(s.title)).who, ["Ava R.", "Ava R.", "Ben T."]);
assert.ok(sets.every((s) => s.period === T.per && s.date >= "2026-11-30" && s.date <= "2026-12-04"), "filed in the week they were printed for");
const up = await t.evaluate(async (runs) => {   // Ben's upside-down page was saved the right way up
    const S = await import("/js/localStore.js?v=57"), R = await import("/js/paperRead.js?v=5"), get = (p) => new Promise((ok) => S.watch(p, (s) => ok(s.data)));
    const ix = await get("work/index"); for (const m of ix.sets) for (const p of (await get("work/s_" + m.id)).pages) if (p.s === "Ben T.") { const im = new Image(); im.src = (await get("work/p_" + p.p)).img; await im.decode(); const k = document.createElement("canvas"); k.width = im.width; k.height = im.height; k.getContext("2d").drawImage(im, 0, 0); return R.readTag(k, runs).turn; }
}, T.runs);
assert.equal(up, 0, "right way up"); assert.deepEqual(errs, []);
await b.close(); console.log("phone codes e2e passed");
