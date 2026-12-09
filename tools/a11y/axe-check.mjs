// Accessibility check (Dec 8, 2026, Eddie: "Push it. Next" after the open-source review, pick 2: axe-core as a testing-only
// check). Opens the pages students and the teacher use, against the Firebase emulators with a signed-in test teacher, and
// runs axe-core (WCAG 2.0/2.1/2.2 A and AA rules) on each. axe-core is never added to the site: it is injected by this
// script only (MPL-2.0, used unchanged from npm; nothing copied into the repo). Nothing here touches the real database.
// Needs what tools/board/vaultraid-glitches-e2e.mjs needs, plus axe-core from npm (AXE=path/to/node_modules/axe-core/axe.min.js).
// Run: node tools/a11y/axe-check.mjs <out dir> [page ...]   Writes <out>/axe-report.json and <out>/axe-report.md.
import fs from "node:fs";
const pw = await import(process.env.PLAYWRIGHT || "playwright"), { chromium } = pw.default || pw;
const BASE = "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK || "./node_modules/firebase/", OUT = process.argv[2] || "./a11y";
const AXE = process.env.AXE || "./node_modules/axe-core/axe.min.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

// Who sees each page: "student" pages are also checked at phone width (390 px).
const PAGES = [
  ["play.html", "student"], ["follow.html", "student"], ["do.html", "student"], ["scan.html", "student"], ["fact.html", "student"],
  ["class.html", "student"], ["login.html", "teacher"], ["home.html", "teacher"], ["remote.html", "teacher"], ["board.html", "board"],
  ["assign.html", "teacher"], ["grades.html", "teacher"], ["progress.html", "teacher"], ["plan.html", "teacher"], ["review.html", "teacher"],
  ["work.html", "teacher"], ["tracker.html", "teacher"], ["studio.html", "teacher"], ["games.html", "teacher"], ["bank.html", "teacher"],
];
const only = process.argv.slice(3);
const list = only.length ? PAGES.filter(([p]) => only.includes(p)) : PAGES;

const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] });
async function context(width, height) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  await ctx.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ path: FB + f, contentType: "text/javascript" }); });
  await ctx.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" }));
  return ctx;
}
await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=teacher@example.com",
  { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: String(Date.now()) } } }) }).catch(() => {});

// A signed-in teacher with a small roster and one game set (made-up first names only).
async function signIn(ctx) {
  const t = await ctx.newPage(); await t.goto(BASE + "/__t.html?emu&pack=calera");
  await t.evaluate(async () => {
    const { auth, db } = await import("/js/firebase.js");
    const A = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"), F = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js");
    const c = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "teachax", email: "teacher@example.com", email_verified: true, name: "Test Teacher" })));
    const u = c.user.uid, d = (p) => F.doc(db, "teacher/" + u + "/" + p);
    await F.setDoc(d("settings/pack"), { pack: "calera", how: "test", at: Date.now() });
    await F.setDoc(d("rosters/all"), { periods: { "1st": ["Ava R.", "Ben T.", "Cara M."] }, at: Date.now() });
    const clues = [{ q: "What is 3 + 4?", a: "7" }, { q: "What is 5 + 6?", a: "11" }];
    await F.setDoc(d("games/s_ax1"), { title: "Check Set", cats: [{ n: "Adding", clues }], at: Date.now() });
    await F.setDoc(d("games/index"), { sets: [{ id: "ax1", title: "Check Set", cats: 1, clues: 2, final: false, per: ["1st"], at: Date.now() }], at: Date.now() });
  });
  await t.close();
}

const results = [];
async function check(ctx, page, who, width) {
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  try {
    await p.goto(BASE + "/" + page + "?emu", { waitUntil: "load", timeout: 30000 });
    await sleep(5000);   // let the page draw from the database
    await p.addScriptTag({ path: AXE });
    const r = await p.evaluate(async () => {
      const out = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations", "incomplete"] });
      const unsure = out.incomplete.filter((v) => v.id === "color-contrast").reduce((n, v) => n + v.nodes.length, 0);
      return { unsure, v: out.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, url: v.helpUrl, n: v.nodes.length,
        where: v.nodes.slice(0, 4).map((x) => ({ t: x.target.join(" "), html: x.html.slice(0, 240), why: (x.failureSummary || "").split("\n").slice(1, 2).join(" ").trim().slice(0, 160) })) })) };
    });
    fs.mkdirSync(OUT + "/shots", { recursive: true }); await p.screenshot({ path: OUT + "/shots/" + page.replace(".html", "") + "-" + width + ".png" });
    results.push({ page, who, width, violations: r.v, unsureContrast: r.unsure, errors: errs.slice(0, 3) });
    console.log(page, width, (r.v.map((v) => v.impact + ":" + v.id + "x" + v.n).join(" ") || "clean") + (r.unsure ? " | contrast to look at by eye: " + r.unsure : ""));
  } catch (e) { results.push({ page, who, width, violations: [], errors: ["could not check: " + e.message.slice(0, 160)] }); console.log(page, width, "FAILED", e.message.slice(0, 120)); }
  await p.close();
}

const wide = await context(1366, 768); await signIn(wide);
for (const [page, who] of list) await check(wide, page, who, 1366);
const phone = await context(390, 844); await signIn(phone);
for (const [page, who] of list.filter(([, w]) => w === "student")) await check(phone, page, who, 390);
await browser.close();

fs.writeFileSync(OUT + "/axe-report.json", JSON.stringify(results, null, 1));
const order = { critical: 0, serious: 1, moderate: 2, minor: 3 };
const byRule = {};
results.forEach((r) => r.violations.forEach((v) => { const k = v.id; (byRule[k] = byRule[k] || { id: k, impact: v.impact, help: v.help, url: v.url, pages: [], n: 0 }); byRule[k].pages.push(r.page + "@" + r.width); byRule[k].n += v.n; }));
const rules = Object.values(byRule).sort((a, b) => order[a.impact] - order[b.impact] || b.n - a.n);
const md = ["# Accessibility check (axe-core, WCAG A + AA)", "", "Pages checked: " + results.length + ". Rules broken: " + rules.length + ".", "",
  "| Impact | Rule | What it means | Elements | Pages |", "|---|---|---|---|---|",
  ...rules.map((r) => "| " + r.impact + " | " + r.id + " | " + r.help + " | " + r.n + " | " + [...new Set(r.pages)].join(", ") + " |"), "",
  "Text axe could not judge for contrast (on a photo, gradient or glass background), to look at by eye:", "",
  ...results.filter((r) => r.unsureContrast).map((r) => "- " + r.page + "@" + r.width + ": " + r.unsureContrast + " elements"), "",
  ...results.filter((r) => r.errors.length).map((r) => "- " + r.page + "@" + r.width + ": " + r.errors.join("; "))];
fs.writeFileSync(OUT + "/axe-report.md", md.join("\n") + "\n");
console.log("rules broken:", rules.length);
