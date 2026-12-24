// One sign-in, shared by every tab (js/authKeep.js). Real pages, the Firebase emulators, a quarter second of delay on the sign-in check.
//   firebase emulators:exec --only firestore,auth,database --project steers-class-board "bash run.sh"
//   run.sh: python3 -m http.server 5000 --bind 127.0.0.1 &  FIREBASE_SDK=<folder with the web SDK files>/ PLAYWRIGHT=<playwright index> node tools/auth/two-tabs-e2e.mjs [part ...]
//   parts: tabs switch out other idb blocked offline popup student view     WAY=today runs them as the site was before the fix, to compare.
import assert from "node:assert/strict"; import { createRequire } from "node:module";
const PW = process.env.PLAYWRIGHT || "playwright", { chromium } = /^\//.test(PW) ? createRequire("/")(PW) : (await import(PW)), BASE = process.env.BASE || "http://127.0.0.1:5000", FB = process.env.FIREBASE_SDK, SDK = "https://www.gstatic.com/firebasejs/12.1.0/", LAG = 250, TODAY = process.env.WAY === "today";
const browser = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessChecks,BlockInsecurePrivateNetworkRequests"] }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, what, ms = 15000) => { const t = Date.now(); for (;;) { const v = await fn().catch(() => null); if (v) return v; if (Date.now() - t > ms) throw new Error("timed out: " + what); await sleep(150); } };
/** A browser of its own. all: the fix is on for everyone, not just where the switch is. */
async function chromebook({ all = !TODAY } = {}) {
    const c = await browser.newContext({ viewport: { width: 1200, height: 700 } }); c.setDefaultTimeout(20000);
    await c.route(/gstatic\.com\/firebasejs\/12\.1\.0\/(.*)$/, (r) => r.fulfill({ path: FB + r.request().url().split("/").pop(), contentType: "text/javascript" })); await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: "", contentType: "text/css" })); await c.route(/\/__t\.html/, (r) => r.fulfill({ body: "<!doctype html><title>t</title>", contentType: "text/html" }));
    await c.route(/accounts:lookup/, async (r) => { await sleep(LAG); r.continue().catch(() => {}); });
    if (all) await c.route(/\/js\/authKeep\.js/, async (r) => { const t = await (await r.fetch()).text(), n = t.replace("FOR_EVERYONE = false", "FOR_EVERYONE = true"); r.fulfill({ body: n, contentType: "text/javascript" }); });
    return c;
}
/** Signs a made-up teacher in on that browser. */
async function teacher(c, who) {
    await fetch("http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents/access?documentId=" + who + "@example.com", { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: { at: { integerValue: "1" } } }) });
    const p = await c.newPage(); await p.goto(BASE + "/__t.html?emu&pack=calera"); const uid = await p.evaluate(async ([who, SDK]) => { const { auth, db } = await import("/js/firebase.js"), A = await import(SDK + "firebase-auth.js"), F = await import(SDK + "firebase-firestore.js"), u = (await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "t" + who, email: who + "@example.com", email_verified: true, name: "Test Teacher" })))).user; await F.setDoc(F.doc(db, "teacher/" + u.uid + "/settings/pack"), { pack: "calera", how: "test", at: Date.now() }); return u.uid; }, [who, SDK]); await p.close(); return uid;
}
/** A tab, with what happens to it written down: loads it did, how often its database was shut. */
async function tab(c, u) { const p = await c.newPage(); p.loads = 0; p.dead = 0; p.on("framenavigated", (f) => { if (f === p.mainFrame()) p.loads++; }); p.on("pageerror", (e) => { if (/terminated/.test(e.message)) p.dead++; }); await p.goto(BASE + u); return p; }
const at = (p) => new URL(p.url()).pathname.slice(1), me = (p) => p.evaluate(async () => { const { auth } = await import("/js/firebase.js"); await auth.authStateReady(); return auth.currentUser ? auth.currentUser.uid : ""; }), trail = async (p, what) => (await p.evaluate(() => Object.keys(localStorage).filter((k) => /trail/i.test(k)).map((k) => localStorage[k]).join(""))).split(what).length - 1;
const kept = (p) => p.evaluate(() => Object.keys(localStorage).filter((k) => /^firebase:authUser:.*\[DEFAULT\]$/.test(k)).length);

const PARTS = {
    async tabs() {   // the bug itself
        const c = await chromebook(), uid = await teacher(c, "tabs"), R = await tab(c, "/remote.html?emu"), B = await tab(c, "/board.html?emu"); await sleep(2500); await R.evaluate(() => localStorage.setItem("school-draft:test", "half a lesson"));
        for (let i = 0; i < 8; i++) { await (i % 2 ? B : R).reload(); await sleep(1300); } const s = { remote: R.loads, board: B.loads, dead: R.dead + B.dead, out: await trail(R, "signed out"), draft: await R.evaluate(() => localStorage.getItem("school-draft:test")) };
        if (!TODAY) { assert.deepEqual(s, { remote: 5, board: 5, dead: 0, out: 0, draft: "half a lesson" }); assert.equal(at(R) + at(B), "remote.htmlboard.html"); assert.equal(await me(B), uid); } return JSON.stringify(s);
    },
    async switch() {   // the one-device switch: on, stays on in other tabs, off again; a sign-in made the old way is kept both times
        const c = await chromebook({ all: false }), uid = await teacher(c, "switcher"), way = (p) => p.evaluate(async () => (await import(performance.getEntriesByType("resource").map((e) => e.name).find((n) => /\/js\/authKeep\.js/.test(n)))).steady);   // the very file the page loaded
        const R = await tab(c, "/remote.html?emu"); await sleep(1500); assert.equal(await way(R), false, "off until asked for");
        await R.goto(BASE + "/remote.html?emu&steady=on"); await R.getByText("Steady sign-in is ON on this device.").waitFor(); assert.equal(await way(R), true); assert.equal(await me(R), uid); const B = await tab(c, "/board.html?emu"); await sleep(1500); assert.equal(await way(B), true, "every tab"); assert.equal(at(B), "board.html");
        await B.goto(BASE + "/board.html?emu&steady=off"); await B.getByText("Steady sign-in is OFF on this device.").waitFor(); assert.equal(await way(B), false); assert.equal(await me(B), uid); return "on, off, still signed in";
    },
    async out() {   // signing out still signs every tab out and clears what was kept
        const c = await chromebook(); await teacher(c, "leaver"); const R = await tab(c, "/remote.html?emu"), B = await tab(c, "/board.html?emu"); await sleep(2500); await B.evaluate(() => localStorage.setItem("school-draft:test", "x")); R.evaluate(async () => { const { logout } = await import("/js/auth.js"); await logout(); }).catch(() => {});
        await until(async () => at(B) === "login.html", "the other tab goes to the sign-in page"); await sleep(1000); assert.equal(await kept(B), 0); assert.equal(await B.evaluate(() => localStorage.getItem("school-draft:test")), null, "drafts cleared"); assert.equal(await me(B), ""); return "both out, cleared";
    },
    async other() {   // another account signs in on this computer: the open tab follows it and drops the first one's things
        const c = await chromebook(), a = await teacher(c, "first"), R = await tab(c, "/remote.html?emu"); await sleep(2500); await R.evaluate(() => localStorage.setItem("school-draft:test", "x")); const b = await teacher(c, "second"); assert.notEqual(a, b); await until(async () => (await me(R)) === b, "the open tab is the second account"); assert.equal(await R.evaluate(() => localStorage.getItem("school-draft:test")), null, "the first one's draft is gone"); return "follows, cleared";
    },
    async idb() {   // a tab was closed in the middle of the old way: the sign-in is only in IndexedDB
        const c = await chromebook(), uid = await teacher(c, "stranded"), p = await c.newPage(); await p.goto(BASE + "/__t.html");
        await p.evaluate(() => new Promise((ok, no) => { const k = Object.keys(localStorage).find((x) => x.startsWith("firebase:authUser:")), v = JSON.parse(localStorage[k]), o = indexedDB.open("firebaseLocalStorageDb", 1); o.onupgradeneeded = () => o.result.createObjectStore("firebaseLocalStorage", { keyPath: "fbase_key" }); o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction("firebaseLocalStorage", "readwrite"); t.objectStore("firebaseLocalStorage").put({ fbase_key: k, value: v }); t.oncomplete = () => { localStorage.removeItem(k); o.result.close(); ok(); }; }; })); assert.equal(await kept(p), 0);
        const R = await tab(c, "/remote.html?emu"); assert.equal(await me(R), uid); assert.equal(at(R), "remote.html"); assert.equal(await kept(R), 1, "and it's back in localStorage"); return "found, moved back";
    },
    async blocked() {   // localStorage refuses to save: IndexedDB is used, and the sign-in lasts through a reload
        const c = await chromebook(); await c.addInitScript(() => { const was = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (this === window.localStorage) throw new DOMException("blocked", "QuotaExceededError"); return was.call(this, k, v); }; }); const uid = await teacher(c, "blocked"), p = await c.newPage(); await p.goto(BASE + "/__t.html?emu"); assert.equal(await me(p), uid); await p.reload(); assert.equal(await me(p), uid); assert.equal(await kept(p), 0); return "still signed in after a reload";
    },
    async offline() {   // the sign-in check can't get through: still signed in, as before
        const c = await chromebook(), uid = await teacher(c, "offline"); await c.route(/accounts:lookup|securetoken/, (r) => r.abort()); const R = await tab(c, "/remote.html?emu"); await sleep(2000); assert.equal(await me(R), uid); assert.equal(at(R), "remote.html"); assert.equal(await trail(R, "signed out"), 0); return "stays in";
    },
    async popup() {   // Google's pop-up through Firebase, the fallback when Google's own window can't load
        const c = await chromebook(), p = await c.newPage(); await p.goto(BASE + "/__t.html?emu"); await me(p); await p.evaluate((SDK) => { const b = document.createElement("button"); b.textContent = "go"; b.onclick = async () => { const { auth } = await import("/js/firebase.js"), A = await import(SDK + "firebase-auth.js"); window.__r = await A.signInWithPopup(auth, new A.GoogleAuthProvider()).then((x) => x.user.email, (e) => "error " + e.code); }; document.body.append(b); }, SDK);
        const [w] = await Promise.all([c.waitForEvent("page"), p.click("button")]); await w.waitForLoadState(); await w.click("#add-account-button"); await w.fill("#email-input", "popup@example.com"); await w.click("#sign-in"); const r = await until(() => p.evaluate(() => window.__r), "the pop-up's answer"); assert.equal(r, "popup@example.com"); assert.equal(await kept(p), 1); return "signed in";
    },
    async student() {   // the assignment page stays the same guest while other student pages come and go
        const c = await chromebook(), W = await c.newPage(); await W.goto(BASE + "/do.html?emu"); await W.evaluate(async (SDK) => { const { getApps } = await import(SDK + "firebase-app.js"), A = await import(SDK + "firebase-auth.js"), auth = A.getAuth(getApps()[0]); await auth.authStateReady(); if (!auth.currentUser) await A.signInAnonymously(auth); const first = auth.currentUser.uid; window.__seen = []; A.onAuthStateChanged(auth, (u) => window.__seen.push(!u ? "nobody" : u.uid === first ? "same" : "new")); }, SDK);
        for (const u of ["play", "vote", "fact", "play", "observe", "follow", "play", "vote"]) { const p = await c.newPage(); await p.goto(BASE + "/" + u + ".html?emu"); await sleep(1000); await p.close(); } const seen = await W.evaluate(() => window.__seen), n = (k) => seen.filter((x) => x === k).length; if (!TODAY) assert.deepEqual([n("nobody"), n("new")], [0, 0]); return "nobody " + n("nobody") + " times, a new guest " + n("new") + " times";
    },
    async view() {   // Student view opens a student page with the teacher's own sign-in
        const c = await chromebook(), uid = await teacher(c, "viewer"), R = await tab(c, "/remote.html?emu"); await sleep(2500); for (const u of ["play.html?emu&watch=abcdefgh", "do.html?emu&peek=1", "follow.html?emu&watch=abcdefgh", "play.html?emu&watch=abcdefgh"]) { const p = await c.newPage(); await p.goto(BASE + "/" + u); await sleep(1100); await p.close(); } const s = { loads: R.loads, out: await trail(R, "signed out"), me: (await me(R)) === uid }; if (!TODAY) assert.deepEqual(s, { loads: 1, out: 0, me: true }); return JSON.stringify(s);
    }
};
const want = process.argv.slice(2).filter((x) => PARTS[x]), list = want.length ? want : Object.keys(PARTS); let bad = 0; const queue = [...list];
await Promise.all([0, 1, 2, 3].map(async () => { for (let k = queue.shift(); k; k = queue.shift()) { try { console.log("ok  ", k + ":", await PARTS[k]()); } catch (e) { bad++; console.log("FAIL", k + ":", String(e && e.message).slice(0, 600)); } } }));
await browser.close(); console.log(bad ? bad + " failed" : "all " + list.length + " good" + (TODAY ? " (as the site was, only to compare)" : "")); process.exit(bad ? 1 : 0);
