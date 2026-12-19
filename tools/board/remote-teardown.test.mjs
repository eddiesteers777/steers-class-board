import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../../js/boardApp.js", import.meta.url), "utf8");
assert.match(app, /window\.addEventListener\("pagehide", \(event\) => \{ flushAll\(\); if \(!event\.persisted\) \{ pageLeft = true; if \(relay\) relay\.stop\(\); \} \}\)/);
assert.match(app, /if \(pageLeft\) \{ if \(r\) r\.stop\(\); return; \}/, "the relay also stops if initialization finishes after page exit");
console.log("Remote relay teardown checks passed");
