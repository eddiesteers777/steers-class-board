// Live games for games accounts in database.rules.json, against the Realtime Database emulator (port 9000).
// Run: node tools/plans/rtdb-rules.test.mjs   Needs RULES_TESTING and DATABASE_SDK (…/node_modules/firebase/database/dist/index.mjs).
import fs from "node:fs";
const RT = await import(process.env.RULES_TESTING || "@firebase/rules-unit-testing"), D = await import(process.env.DATABASE_SDK || "firebase/database"), { ref, set, get, update } = D;
const env = await RT.initializeTestEnvironment({ projectId: "plans-rtdb-test", database: { rules: fs.readFileSync("database.rules.json", "utf8"), host: "127.0.0.1", port: 9000 } });
await env.clearDatabase();
const g = (uid, email, v = true) => env.authenticatedContext(uid, { email, email_verified: v, firebase: { sign_in_provider: "google.com" } }).database();
const owner = g("qjry6kjyhdWXAlnpXHtYglOY4Cy1", "owner@example.com"), free = g("free", "Free.One@Example.com"), plus = g("plus", "plus@example.com"), out = g("out", "out@example.com"), fake = g("fake", "free.one@example.com", false);
const kid = env.authenticatedContext("kid", { firebase: { sign_in_provider: "anonymous" } }).database();
let n = 0; const ok = async (p) => { await RT.assertSucceeds(p); n++; }, no = async (p) => { await RT.assertFails(p); n++; };
// only the owner says who may host
await ok(set(ref(owner, "gameHosts/free,one@example,com"), "games")); await ok(set(ref(owner, "gameHosts/plus@example,com"), "plus")); await no(set(ref(owner, "gameHosts/x@example,com"), "all"));
await no(set(ref(free, "gameHosts/free,one@example,com"), "plus")); await no(set(ref(out, "gameHosts/out@example,com"), "plus")); await no(get(ref(free, "gameHosts")));
// the live game: only its teacher
const live = (x) => ({ j: JSON.stringify(x || { v: 1 }), at: 1 });
for (const [db, me] of [[free, "free"], [plus, "plus"], [owner, "qjry6kjyhdWXAlnpXHtYglOY4Cy1"]]) { for (const k of ["room", "cmd"]) { await ok(set(ref(db, "live/" + me + "/" + k), live())); await ok(get(ref(db, "live/" + me + "/" + k))); } await ok(set(ref(db, "probe/" + me), 1)); await no(set(ref(db, "live/" + me + "/other"), live())); }
await no(get(ref(plus, "live/free/room"))); await no(get(ref(kid, "live/free/room"))); await no(set(ref(kid, "live/kid/room"), live()));
for (const [db, me] of [[out, "out"], [fake, "fake"]]) { await no(set(ref(db, "live/" + me + "/room"), live())); await no(set(ref(db, "probe/" + me), 1)); }
// rooms: Free opens Vault Raid and Kraken, Plus and the owner every mode
const room = (me, gk, x) => ({ j: JSON.stringify({ ...(gk ? { gk } : {}), owner: me, title: '"gk":"kraken"', ...x }), owner: me, status: "lobby", at: 1 });
await ok(set(ref(free, "rooms/111111/d"), room("free"))); await ok(set(ref(free, "rooms/111112/d"), room("free", "kraken")));
for (const k of ["grab", "reef", "dive"]) { await no(set(ref(free, "rooms/111113/d"), room("free", k))); await no(update(ref(free, "rooms/111111/d"), room("free", k))); await ok(set(ref(plus, "rooms/222222/d"), room("plus", k))); await ok(set(ref(owner, "rooms/333333/d"), room("qjry6kjyhdWXAlnpXHtYglOY4Cy1", k))); }
await no(set(ref(plus, "rooms/111111/d"), room("plus"))); await no(set(ref(out, "rooms/444444/d"), room("out"))); await no(set(ref(fake, "rooms/444444/d"), room("fake"))); await no(set(ref(kid, "rooms/444444/d"), room("kid")));
await ok(get(ref(kid, "rooms/111111/d"))); await ok(set(ref(kid, "rooms/111111/p/kid"), { nm: "Ava", at: 1 })); await ok(get(ref(free, "rooms/111111/p"))); await no(get(ref(plus, "rooms/111111/p")));
// taken off the list: shut out at once
await ok(set(ref(owner, "gameHosts/free,one@example,com"), null)); await no(set(ref(free, "live/free/room"), live())); await no(set(ref(free, "rooms/555555/d"), room("free")));
await env.cleanup(); console.log("live game rules: " + n + " checks passed"); process.exit(0);
