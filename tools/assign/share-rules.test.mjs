// Share with a teacher (Dec 15): the share/{token} block in firestore.rules, against the Firestore emulator.
// Run: firebase emulators:exec --only firestore "node tools/assign/share-rules.test.mjs"
// Needs RULES_TESTING (path to @firebase/rules-unit-testing) and FIRESTORE_SDK (path to firebase/firestore).
// The teacher is approved through access/{email} (from "added"), like any teacher who isn't the site owner.
import fs from "node:fs";
const RT = await import(process.env.RULES_TESTING || "@firebase/rules-unit-testing");
const F = await import(process.env.FIRESTORE_SDK || "firebase/firestore");
const { initializeTestEnvironment, assertSucceeds, assertFails } = RT;
const { doc, getDoc, setDoc, deleteDoc, collection, getDocs } = F;
const env = await initializeTestEnvironment({ projectId: "steers-class-board", firestore: { rules: fs.readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
await env.withSecurityRulesDisabled(async (c) => {
    for (const e of ["t1@example.com", "t2@example.com"]) await setDoc(doc(c.firestore(), "access/" + e), { email: e, from: "added" });
});
const g = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true, firebase: { sign_in_provider: "google.com" } }).firestore();
const t1 = g("t1", "t1@example.com"), t2 = g("t2", "t2@example.com"), anyone = env.unauthenticatedContext().firestore();
const guest = env.authenticatedContext("anon1", { firebase: { sign_in_provider: "anonymous" } }).firestore();
let n = 0; const ok = async (p) => { await assertSucceeds(p); n++; }, no = async (p) => { await assertFails(p); n++; };
const T = "Ab3dEf6hIj9kLm2nOp5qRs8t", T2 = "Zz3dEf6hIj9kLm2nOp5qRs8t", body = (o) => ({ owner: o, kind: "share", v: 1, title: "x", qs: [] });

await ok(setDoc(doc(t1, "share/" + T), body("t1")));                 // the teacher makes a link
await no(setDoc(doc(t1, "share/short"), body("t1")));                // only a full 24-character token
await no(setDoc(doc(t1, "share/" + T2), body("t2")));                // not in someone else's name
await no(setDoc(doc(t1, "share/" + T2), { owner: "t1", kind: "asg" }));
await no(setDoc(doc(guest, "share/" + T2), body("anon1")));          // a student guest can't make one
await no(setDoc(doc(anyone, "share/" + T2), body("x")));             // nor can someone signed out
await ok(getDoc(doc(anyone, "share/" + T)));                         // anyone with the link reads it, no sign-in
await ok(getDoc(doc(guest, "share/" + T)));
await ok(getDoc(doc(anyone, "share/" + T2)));                        // a missing link just reads as not there
await no(getDocs(collection(anyone, "share")));                      // nobody can list the links
await no(getDocs(collection(t1, "share")));
await no(setDoc(doc(anyone, "share/" + T), body("x")));              // nobody else changes it
await no(setDoc(doc(t2, "share/" + T), body("t2")));
await no(setDoc(doc(t2, "share/" + T), body("t1")));
await no(setDoc(doc(t1, "share/" + T), body("t2")));                 // the owner can't hand it to someone else
await ok(setDoc(doc(t1, "share/" + T), Object.assign(body("t1"), { key: true })));
await no(deleteDoc(doc(t2, "share/" + T)));
await no(deleteDoc(doc(anyone, "share/" + T)));
await ok(deleteDoc(doc(t1, "share/" + T)));                          // Turn off the link
await env.cleanup();
console.log("share rules: " + n + " checks passed");
