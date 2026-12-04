// Student scans (scan/{code}) in firestore.rules, against the Firestore emulator.
// Run: firebase emulators:exec --only firestore --project steers-class-board "node tools/scan/rules.test.mjs"
// Needs @firebase/rules-unit-testing (RULES_TESTING=path/to/node_modules/@firebase/rules-unit-testing/dist/index.cjs.js
// or the package) and the firebase SDK (FIRESTORE_SDK=path/to/node_modules/firebase/firestore).
import fs from "node:fs";
const RT = await import(process.env.RULES_TESTING || "@firebase/rules-unit-testing");
const F = await import(process.env.FIRESTORE_SDK || "firebase/firestore");
const { initializeTestEnvironment, assertSucceeds, assertFails } = RT;
const { doc, getDoc, setDoc, deleteDoc, collection, getDocs } = F;
const env = await initializeTestEnvironment({ projectId: "steers-class-board", firestore: { rules: fs.readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
await env.withSecurityRulesDisabled(async (c) => {   // two approved teachers
    await setDoc(doc(c.firestore(), "access/t1@example.com"), { email: "t1@example.com", from: "added" });
    await setDoc(doc(c.firestore(), "access/t2@example.com"), { email: "t2@example.com", from: "added" });
});
const g = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true, firebase: { sign_in_provider: "google.com" } }).firestore();
const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: "anonymous" } }).firestore();
const T = g("t1", "t1@example.com"), T2 = g("t2", "t2@example.com"), A = anon("kidA"), B = anon("kidB");
let n = 0; const ok = async (p) => { await assertSucceeds(p); n++; }, no = async (p) => { await assertFails(p); n++; };
const jpeg = (chars) => "data:image/jpeg;base64," + "A".repeat(chars - 23);
const page = (img = jpeg(5000)) => ({ img, w: 1082, h: 1400, at: Date.now() });
const me = (ni = 0, nmv = "Ava R.", np = 1) => ({ per: "1st", ni, nm: nmv, n: np, at: Date.now() });

// opening: approved teachers only, own code, kind 'scan'
await no(setDoc(doc(A, "scan/123456"), { owner: "kidA", kind: "scan", status: "open" }));
await no(setDoc(doc(T, "scan/023456"), { owner: "t1", kind: "scan", status: "open" }));
await no(setDoc(doc(T, "scan/123456"), { owner: "t2", kind: "scan", status: "open" }));
await ok(setDoc(doc(T, "scan/123456"), { owner: "t1", kind: "scan", status: "open", title: "Exit ticket", per: "1st", names: { "1st": ["Ava R.", "Ben S."] }, at: 1 }));
await ok(getDoc(doc(A, "scan/123456")));
await no(getDocs(collection(A, "scan")));
await no(setDoc(doc(T2, "scan/123456"), { owner: "t2", kind: "scan", status: "closed" }));
await no(setDoc(doc(A, "scan/123456"), { owner: "t1", kind: "scan", status: "open", title: "hacked" }));

// a student's own entry
await ok(setDoc(doc(A, "scan/123456/p/kidA"), me()));
await no(setDoc(doc(A, "scan/123456/p/kidB"), me(1, "Ben S.")));                       // someone else's entry
await no(setDoc(doc(A, "scan/123456/p/kidA"), { ...me(), n: 3 }));                       // at most 2 pages
await no(setDoc(doc(A, "scan/123456/p/kidA"), { ...me(), extra: 1 }));                   // only these fields
await no(setDoc(doc(A, "scan/123456/p/kidA"), { ...me(), nm: "x".repeat(25) }));
await ok(getDoc(doc(A, "scan/123456/p/kidA")));
await no(getDoc(doc(B, "scan/123456/p/kidA")));
await no(getDocs(collection(A, "scan/123456/p")));

// pages: own two slots only, JPEG data under the cap, never readable by a student
await ok(setDoc(doc(A, "scan/123456/i/kidA_1"), page()));
await ok(setDoc(doc(A, "scan/123456/i/kidA_2"), page(jpeg(899000))));                    // a near-full page
await ok(setDoc(doc(A, "scan/123456/i/kidA_1"), page()));                                // retake overwrites
await no(setDoc(doc(A, "scan/123456/i/kidA_3"), page()));                                // no third page
await no(setDoc(doc(A, "scan/123456/i/kidB_1"), page()));                                // not someone else's slot
await no(setDoc(doc(A, "scan/123456/i/kidA_1"), page(jpeg(900001))));                    // over the cap
await no(setDoc(doc(A, "scan/123456/i/kidA_1"), page("data:image/png;base64,AAAA")));    // JPEG only
await no(setDoc(doc(A, "scan/123456/i/kidA_1"), page("data:image/jpeg;base64,<script>")));
await no(setDoc(doc(A, "scan/123456/i/kidA_1"), { ...page(), nm: "x" }));
await no(setDoc(doc(A, "scan/123456/i/kidA_1"), { ...page(), w: 5000 }));
await no(getDoc(doc(A, "scan/123456/i/kidA_1")));                                        // even their own
await no(getDocs(collection(A, "scan/123456/i")));
await no(deleteDoc(doc(B, "scan/123456/i/kidA_2")));
await ok(deleteDoc(doc(A, "scan/123456/i/kidA_2")));                                     // took the back off
await ok(setDoc(doc(B, "scan/123456/i/kidB_1"), page()));
await ok(setDoc(doc(B, "scan/123456/p/kidB"), me(1, "Ben S.")));

// the teacher who opened it sees everything; another teacher sees nothing
await ok(getDocs(collection(T, "scan/123456/p")));
await ok(getDoc(doc(T, "scan/123456/i/kidA_1")));
await no(getDocs(collection(T2, "scan/123456/p")));
await no(getDoc(doc(T2, "scan/123456/i/kidA_1")));
await no(deleteDoc(doc(T2, "scan/123456/i/kidA_1")));

// closed: nothing more from students
await ok(setDoc(doc(T, "scan/123456"), { owner: "t1", kind: "scan", status: "closed", title: "Exit ticket", per: "1st", names: { "1st": ["Ava R.", "Ben S."] }, at: 1 }));
await no(setDoc(doc(A, "scan/123456/i/kidA_1"), page()));
await no(setDoc(doc(A, "scan/123456/p/kidA"), me()));
await no(deleteDoc(doc(A, "scan/123456/i/kidA_1")));

// filing: the teacher deletes the copies and the scan
await ok(deleteDoc(doc(T, "scan/123456/i/kidA_1")));
await ok(deleteDoc(doc(T, "scan/123456/p/kidA")));
await no(deleteDoc(doc(T2, "scan/123456")));
await ok(deleteDoc(doc(T, "scan/123456")));
await env.cleanup();
console.log("scan rules: " + n + " checks passed");
