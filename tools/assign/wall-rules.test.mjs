// The live wall in database.rules.json (Dec 22, phase 4), against the Realtime Database emulator (port 9000).
// Run: node tools/assign/wall-rules.test.mjs   Needs RULES_TESTING and DATABASE_SDK, as tools/plans/rtdb-rules.test.mjs does.
import fs from "node:fs";
const RT = await import(process.env.RULES_TESTING || "@firebase/rules-unit-testing"), D = await import(process.env.DATABASE_SDK || "firebase/database"), { ref, set, get, update, remove, serverTimestamp } = D;
const env = await RT.initializeTestEnvironment({ projectId: "wall-rules-test", database: { rules: fs.readFileSync("database.rules.json", "utf8"), host: "127.0.0.1", port: 9000 } });
await env.clearDatabase(); await env.withSecurityRulesDisabled((c) => set(ref(c.database(), "hosts/host2"), true));
const g = (uid) => env.authenticatedContext(uid, { email: uid + "@example.com", email_verified: true, firebase: { sign_in_provider: "google.com" } }).database(), kid = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: "anonymous" } }).database();
const ME = "qjry6kjyhdWXAlnpXHtYglOY4Cy1", me = g(ME), host2 = g("host2"), out = g("out"), ava = kid("ava"), ben = kid("ben"), nobody = env.unauthenticatedContext().database(), at = serverTimestamp();
let n = 0; const ok = async (p) => { await RT.assertSucceeds(p); n++; }, no = async (p) => { await RT.assertFails(p); n++; };
const on = (o, p = "5th") => ({ on: { o, p, at: Date.now() } }), pad = (x) => Object.assign({ n: 2, p: "5th", k: "0_3", a: at, o: { 0: "s1.0.3.0.a,b;c,d" } }, x);
// closed: nobody can send
await no(set(ref(ava, "walls/123456/s/ava"), pad())); await no(get(ref(ava, "walls/123456/s")));
// only a teacher opens it, in their own name
for (const db of [ava, out, nobody]) await no(set(ref(db, "walls/123456"), on("x"))); await no(set(ref(ava, "walls/123456"), on("ava"))); await no(set(ref(out, "walls/123456"), on("out"))); await no(set(ref(host2, "walls/123456"), on(ME)));
await no(set(ref(me, "walls/12"), on(ME))); await ok(set(ref(me, "walls/123456"), on(ME))); await no(set(ref(host2, "walls/123456"), on("host2"))); await no(remove(ref(host2, "walls/123456")));
await ok(set(ref(host2, "walls/222222"), on("host2")));
// a student writes only their own pad, in the open period, and reads nobody's
await ok(set(ref(ava, "walls/123456/s/ava"), pad())); await ok(update(ref(ava, "walls/123456/s/ava"), { a: at, "o/1": "s2.0.3.0.a,b", x: "x = 4" })); await ok(update(ref(ava, "walls/123456/s/ava"), { off: 1 }));
await no(set(ref(ava, "walls/123456/s/ben"), pad())); await no(set(ref(nobody, "walls/123456/s/ava"), pad())); await no(set(ref(ben, "walls/123456/s/ben"), pad({ p: "4th" }))); await no(remove(ref(ava, "walls/123456/s/ava")));
for (const x of ["s", "s/ava", "s/ben", ""]) { await no(get(ref(ben, "walls/123456/" + x))); await no(get(ref(host2, "walls/123456/" + x))); } await ok(get(ref(ben, "walls/123456/on"))); await no(get(ref(nobody, "walls/123456/on")));
// no names or anything else, nothing oversized
for (const x of [{ nm: "Ava" }, { n: 99 }, { k: "y".repeat(41) }, { x: "y".repeat(301) }, { o: { 0: "y".repeat(4001) } }, { o: { 1000: "s" } }, { o: { a: "s" } }, { a: Date.now() + 1e7 }, { off: 2 }]) await no(set(ref(ben, "walls/123456/s/ben"), pad(x)));
// the teacher sees them all, and closing it ends it
await ok(get(ref(me, "walls/123456/s"))); await no(get(ref(me, "walls/222222/s"))); await ok(remove(ref(me, "walls/123456"))); await no(update(ref(ava, "walls/123456/s/ava"), { a: at, "o/2": "s" }));
await env.cleanup(); console.log("live wall rules: " + n + " checks passed"); process.exit(0);
