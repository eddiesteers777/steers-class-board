// Hub tForget (Dec 16, first names only): node tools/hub/forget.test.mjs. Made-up names only.
import assert from "node:assert/strict";
import { makeHub, HubError } from "../../functions-hub/hub.js";
import { T, fakeStore, UID, seed } from "./fixture.mjs";
const store = fakeStore(JSON.parse(JSON.stringify(seed)));
const hub = makeHub(store, { now: () => T, approved: async (t) => t.email === "teacher@x.org" });
const teacher = { uid: UID, token: { email: "teacher@x.org", email_verified: true, firebase: { sign_in_provider: "google.com" } } };
const R = "teacher/" + UID + "/rosters/all";
// codes and sign-ins under the old names; another teacher's untouched
store.docs.set("hubKids/" + UID + "_1st_ava-r", { uid: UID, per: "1st", nm: "Ava R.", h: "x", s: "y" });
store.docs.set("hubKids/" + UID + "_5th_dan-m", { uid: UID, per: "5th", nm: "Dan M.", h: "x", s: "y" });
store.docs.set("hubKids/other_1st_ava-r", { uid: "other", per: "1st", nm: "Ava R.", h: "x", s: "y" });
store.docs.set("hubSess/abc", { uid: UID, per: "1st", nm: "Ava R.", kid: UID + "_1st_ava-r", exp: T + 1e9 });
// nothing changed yet: names still on the roster, nothing taken
assert.deepEqual(await hub({ op: "tForget" }, teacher), { kids: 0, sess: 0, at: T });
// the roster switches to first names (Dan stays Dan M. here: his code stays)
store.docs.set(R, { periods: { "1st": ["Ava", "Ben", "Cara"], "5th": ["Dan M.", "Eve"] } });
assert.deepEqual(await hub({ op: "tForget" }, teacher), { kids: 1, sess: 1, at: T });
assert.equal(store.docs.has("hubKids/" + UID + "_1st_ava-r"), false);
assert.equal(store.docs.has("hubSess/abc"), false);
assert.equal(store.docs.has("hubKids/" + UID + "_5th_dan-m"), true, "still on the list: kept");
assert.equal(store.docs.has("hubKids/other_1st_ava-r"), true, "another teacher's: kept");
// teacher only
try { await hub({ op: "tForget" }, null); assert.fail("should refuse"); } catch (e) { assert.ok(e instanceof HubError); }
console.log("hub forget.test: all passed");
