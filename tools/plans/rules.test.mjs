// What each plan can read and write (firestore.rules), against the Firestore emulator.
// Run and needs: the same as tools/access/rules.test.mjs (RULES_TESTING, FIRESTORE_SDK, OWNER_EMAIL).
import fs from "node:fs";
const RT = await import(process.env.RULES_TESTING || "@firebase/rules-unit-testing"), F = await import(process.env.FIRESTORE_SDK || "firebase/firestore");
const { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } = F, OWNER = process.env.OWNER_EMAIL; if (!OWNER) throw new Error("set OWNER_EMAIL");
const env = await RT.initializeTestEnvironment({ projectId: "steers-class-board", firestore: { rules: fs.readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const g = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true, firebase: { sign_in_provider: "google.com" } }).firestore();
const owner = g("own", OWNER), free = g("free", "free@example.com"), plus = g("plus", "plus@example.com"), full = g("full", "full@example.com"), out = g("out", "out@example.com");
const guest = env.authenticatedContext("kid", { firebase: { sign_in_provider: "anonymous" } }).firestore();
let n = 0; const ok = async (p) => { await RT.assertSucceeds(p); n++; }, no = async (p) => { await RT.assertFails(p); n++; };
const entry = (e, x) => ({ email: e, at: serverTimestamp(), from: "added", ...x });
// only the owner gives a plan, and only a real one
await ok(setDoc(doc(owner, "access/free@example.com"), entry("free@example.com", { plan: "games" })));
await ok(setDoc(doc(owner, "access/plus@example.com"), entry("plus@example.com", { plan: "plus" })));
await ok(setDoc(doc(owner, "access/full@example.com"), entry("full@example.com")));
await no(setDoc(doc(owner, "access/x@example.com"), entry("x@example.com", { plan: "everything" })));
await no(setDoc(doc(free, "access/free@example.com"), entry("free@example.com", { plan: "plus" })));
await no(setDoc(doc(free, "access/free@example.com"), entry("free@example.com")));
await no(updateDoc(doc(free, "access/free@example.com"), { plan: "plus" }));
await no(deleteDoc(doc(free, "access/free@example.com")));
await ok(getDoc(doc(free, "access/free@example.com")));
const room = (db, me, code, gk) => setDoc(doc(db, "rooms/" + code), Object.assign({ owner: me, status: "lobby" }, gk == null ? {} : { gk }));
// games accounts: their own question sets, and nothing else (Plus: reports too)
for (const [db, me] of [[free, "free"], [plus, "plus"]]) {
    for (const p of ["games/s_a"].concat(me === "plus" ? ["games/results"] : [])) { await ok(setDoc(doc(db, "teacher/" + me + "/" + p), { a: 1 })); await ok(getDoc(doc(db, "teacher/" + me + "/" + p))); }
    const sets = (n) => setDoc(doc(db, "teacher/" + me + "/games/index"), { sets: Array.from({ length: n }, (_, i) => ({ id: "x" + i })) });
    await ok(sets(10)); await (me === "plus" ? ok : no)(sets(11)); await ok(getDoc(doc(db, "teacher/" + me + "/games/index")));
    for (const p of ["games/room", "games/cmd", "games/fact"].concat(me === "free" ? ["games/results"] : [])) await no(setDoc(doc(db, "teacher/" + me + "/" + p), { a: 1 }));   // a live game never saves here
    await no(room(db, me, "999999")); await no(room(db, me, "999998", "kraken"));
    for (const p of ["settings/pack", "rosters/all", "board/state", "data/index", "data/i_x", "prof/x", "standards/progress", "ink/x", "weekfiles/x", "flu/index"]) { await no(setDoc(doc(db, "teacher/" + me + "/" + p), { a: 1 })); await no(getDoc(doc(db, "teacher/" + me + "/" + p))); }
    for (const p of ["teacher/full/games/index", "teacher/own/games/index", "teacher/own/rosters/all"]) await no(getDoc(doc(db, p)));
    await no(setDoc(doc(db, "asg/123456"), { owner: me, kind: "asg" })); await no(setDoc(doc(db, "pub/" + me), { a: 1 })); await no(setDoc(doc(db, "flu/123456"), { owner: me }));
}
// full teachers still open rooms here in every mode, and students still join them
await ok(room(full, "full", "111111")); for (const k of ["grab", "reef", "dive", "kraken"]) await ok(room(full, "full", "111112", k));
await no(updateDoc(doc(free, "rooms/111111"), { status: "done" })); await no(room(out, "out", "444444"));
await ok(getDoc(doc(guest, "rooms/111111"))); await ok(setDoc(doc(guest, "rooms/111111/p/kid"), { nm: "Ava", at: 1 })); await ok(getDoc(doc(full, "rooms/111111/p/kid"))); await no(getDoc(doc(plus, "rooms/111111/p/kid")));
// a teacher who comes down from Plus with 12 sets can still edit and remove, not add
await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "teacher/free/games/index"), { sets: Array.from({ length: 12 }, (_, i) => ({ id: "x" + i })) }));
const down = (n) => setDoc(doc(free, "teacher/free/games/index"), { sets: Array.from({ length: n }, (_, i) => ({ id: "x" + i })) }); await no(down(13)); await ok(down(12)); await ok(down(11));
// full teachers and the owner: as before plans
for (const [db, me] of [[full, "full"], [owner, "own"]]) for (const p of ["rosters/all", "board/state", "data/index", "prof/x", "games/index", "settings/pack", "a/b/c/d"]) { await ok(setDoc(doc(db, "teacher/" + me + "/" + p), { a: 1 })); await ok(getDoc(doc(db, "teacher/" + me + "/" + p))); }
await ok(setDoc(doc(full, "asg/123456"), { owner: "full", kind: "asg" }));
// an owner who also has a games entry is still the owner; a plan taken away opens or shuts at once
await ok(setDoc(doc(owner, "access/" + OWNER.toLowerCase()), entry(OWNER.toLowerCase(), { plan: "games" }))); await ok(setDoc(doc(owner, "teacher/own/board/state"), { a: 2 }));
await ok(setDoc(doc(owner, "access/free@example.com"), entry("free@example.com"))); await ok(setDoc(doc(free, "teacher/free/board/state"), { a: 1 }));
await ok(deleteDoc(doc(owner, "access/plus@example.com"))); await no(getDoc(doc(plus, "teacher/plus/games/index"))); await no(getDoc(doc(out, "teacher/out/games/index")));
await env.cleanup(); console.log("plan rules: " + n + " checks passed");
