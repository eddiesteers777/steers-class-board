import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const skin = read("../../css/skin.css");
const assign = read("../../css/assign.css");
const shell = read("../../js/studentsShell.js");
const rule = (css, selector) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = css.match(new RegExp(escaped + "\\{([^}]*)\\}"));
    return match ? match[1] : "";
};

assert.match(skin, /\.nowcard,.hm-side,.wk-hero,.tk-top,.sxh,.asHead\{background:var\(--s-grad\)!important\}/);
assert.match(rule(assign, ".asHead"), /isolation:isolate/);
assert.match(rule(assign, ".asHead"), /margin:4px 0 14px/);
assert.doesNotMatch(rule(assign, ".asHead"), /overflow:hidden/);
assert.match(rule(assign, ".asHead::before"), /z-index:0;overflow:hidden;border-radius:inherit/);
assert.match(rule(assign, ".asHead>*"), /position:relative;z-index:1/);
assert.match(rule(assign, ".asHead h2"), /color:#fff/);
assert.match(rule(shell, ".sxh::before"), /overflow:hidden;border-radius:inherit/);
assert.match(shell, /hero\.className = "sxh asHead"/);
assert.match(rule(shell, ".sxh h1"), /color:#fff/);

console.log("assignment hero tests passed");
