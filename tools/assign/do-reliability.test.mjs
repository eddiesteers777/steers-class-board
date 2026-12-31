// Cross-device assignment recovery guards. Run: node tools/assign/do-reliability.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const js = readFileSync(new URL("../../js/do.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../do.html", import.meta.url), "utf8");

assert.match(js, /setTimeout\(\(\) => \{\s*saveRetries\.delete\(k\); if \(dirty\.has\(k\)\) save\(k\);\s*\}, 4000\)/, "a failed answer retries after four seconds");
assert.match(js, /ST\.saved === "fail" \|\| dirty\.size/, "a dirty answer never gets a Saved label");

assert.ok(js.indexOf("CYA.set(key, Date.now())") > js.indexOf("const r = await Promise.race"), "carry is cached only after its response");
assert.match(js, /CYA\.set\(key, null\); ST\.cyState = first \? "error" : "ok"/, "a failed first carry remains retryable");
assert.match(js, /setTimeout\(\(\) => no\(new Error\("carry timeout"\)\), 10000\)/, "carry has a ten-second deadline");
assert.match(js, /holdPage\("Couldn't check your other Chromebooks\."[\s\S]*"Try again"/, "carry timeout exposes a Try again path");

assert.match(js, /ST\.rIn = ST\.rErr = true/, "a corrections listener error reaches the retry state");
assert.match(js, /}, 10000\);/, "corrections loading has a ten-second deadline");
assert.match(js, /if \(at < ST\.(?:resRAt|resKAt)\) return/, "older corrections snapshots are ignored");
assert.match(js, /if \(ST\.rErr\) return holdPage\("Couldn't load your corrections\./, "corrections errors show a retry page");
assert.ok(+(/js\/do\.js\?v=(\d+)/.exec(html) || [])[1] >= 94, "the student page loads the revised script (v94) or a newer one");

console.log("do reliability checks passed");
