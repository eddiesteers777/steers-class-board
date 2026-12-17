// First names only (Dec 16): the teacher may rename the name on a student's entry and nothing else.
// Run: firebase emulators:exec --only firestore --project steers-class-board "node tools/firstnames/rules.test.mjs"
// (RULES_TESTING / FIRESTORE_SDK as in tools/scan/rules.test.mjs). Made-up names only.
import fs from "node:fs";
const RT = await import(process.env.RULES_TESTING || "@firebase/rules-unit-testing");
const F = await import(process.env.FIRESTORE_SDK || "firebase/firestore");
const { initializeTestEnvironment, assertSucceeds, assertFails } = RT;
const { doc, setDoc, updateDoc } = F;
const env = await initializeTestEnvironment({ projectId: "steers-class-board", firestore: { rules: fs.readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "access/t1@example.com"), { email: "t1@example.com" });
    await setDoc(doc(db, "access/t2@example.com"), { email: "t2@example.com" });
    await setDoc(doc(db, "asg/123456"), { owner: "t1", kind: "asg", status: "closed", names: {} });
    await setDoc(doc(db, "asg/123456/p/kidA"), { per: "1st", ni: 0, nm: "Ava R.", at: 1, done: true });
    await setDoc(doc(db, "flu/234567"), { owner: "t1", kind: "flu", status: "closed", names: {} });
    await setDoc(doc(db, "flu/234567/p/kidA"), { per: "1st", ni: 0, nm: "Ava R.", at: 1, runs: [] });
    await setDoc(doc(db, "scan/345678"), { owner: "t1", kind: "scan", status: "closed", names: {} });
    await setDoc(doc(db, "scan/345678/p/kidA"), { per: "1st", ni: 0, nm: "Ava R.", n: 2, at: 1 });
});
const g = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true, firebase: { sign_in_provider: "google.com" } }).firestore();
const T = g("t1", "t1@example.com"), T2 = g("t2", "t2@example.com"), A = env.authenticatedContext("kidA", { firebase: { sign_in_provider: "anonymous" } }).firestore();
let n = 0; const ok = async (p) => { await assertSucceeds(p); n++; }, no = async (p) => { await assertFails(p); n++; };
for (const path of ["asg/123456/p/kidA", "flu/234567/p/kidA", "scan/345678/p/kidA"]) {
    await ok(updateDoc(doc(T, path), { nm: "Ava" }));                      // the owner renames
    await no(updateDoc(doc(T, path), { nm: "Ava", ni: 3 }));               // and nothing else
    await no(updateDoc(doc(T, path), { per: "2nd" }));
    await no(updateDoc(doc(T, path), { nm: "x".repeat(25) }));
    await no(updateDoc(doc(T2, path), { nm: "Zed" }));                     // another teacher can't
    await no(updateDoc(doc(A, path), { nm: "Zed" }));                      // the student can't on a closed one
}
console.log("firstnames rules.test: " + n + " checks passed");
