// Dec 17 (test corrections made by the server): the hub server (functions-hub/) scores a student's test with the very
// same code the teacher's Assignments page uses (js/assignCore.js and js/extTest.js, with everything they import), so
// the corrections it makes can't differ from the page's. A function deploys only its own folder, so this copies those
// files into functions-hub/shared/ (not kept in git: .gitignore), unchanged. deploy-hub.yml runs it before the tests
// and the deploy, and runs again whenever one of these files changes on main.
// Run: node tools/hub/share-scoring.mjs [--check]   --check: only say whether functions-hub/shared/ is up to date
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const JS = path.join(ROOT, "js"), OUT = path.join(ROOT, "functions-hub", "shared");
export const ENTRY = ["assignCore.js", "extTest.js", "carry.js"];   // Dec 17: carry.js for op carry (carryAhead.js)

/** Every file the entry files import, following relative imports ("./x.js?v=3" is x.js). */
export function closure(entry = ENTRY) {
    const seen = new Set(), todo = entry.slice();
    while (todo.length) {
        const f = todo.pop(); if (seen.has(f)) continue;
        const src = fs.readFileSync(path.join(JS, f), "utf8"); seen.add(f);
        const re = /(?:^|\n)\s*(?:import|export)\s[^;]*?\sfrom\s+["']([^"']+)["']|(?:^|\n)\s*import\s+["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g;
        let m; while ((m = re.exec(src))) {
            const spec = m[1] || m[2] || m[3];
            if (!spec.startsWith("./")) throw new Error(f + " imports " + spec + ": the server copy only takes files from js/");
            const name = spec.slice(2).replace(/[?#].*$/, "");
            if (name.includes("/")) throw new Error(f + " imports " + spec + ": only files directly in js/");
            if (!seen.has(name)) todo.push(name);
        }
    }
    return [...seen].sort();
}

const files = closure();
if (process.argv.includes("--check")) {
    const stale = files.filter((f) => { try { return fs.readFileSync(path.join(OUT, f), "utf8") !== fs.readFileSync(path.join(JS, f), "utf8"); } catch (e) { return true; } });
    if (stale.length) { console.error("functions-hub/shared is out of date: " + stale.join(", ") + ". Run node tools/hub/share-scoring.mjs"); process.exit(1); }
    // and the copy loads in Node with everything functions-hub/fixAhead.js, carryAhead.js and workDone.js call (no browser-only code on the way)
    const C = await import(new URL("file://" + path.join(OUT, "assignCore.js"))), E = await import(new URL("file://" + path.join(OUT, "extTest.js")));
    const need = ["isTest", "fixAhead", "renumber", "joinEntries", "scoreRows", "finished", "fixReady", "missedByStudent", "fixDoc", "fixHold", "shownOf", "releaseDue", "resultDoc",
        "isPaper", "usesPriv", "paperEntry", "paperPlanFor", "fixMine", "fixNeed", "creditOf", "isRight", "itemAt", "skillState", "sentBack", "markOf"].filter((k) => typeof C[k] !== "function")
        .concat(["paperKeys", "paperKeysAt", "extEntries", "isExtId"].filter((k) => typeof E[k] !== "function").map((k) => "extTest." + k));
    const CY = await import(new URL("file://" + path.join(OUT, "carry.js")));
    if (typeof CY.carryFor !== "function") need.push("carry.carryFor");
    if (need.length) { console.error("functions-hub/shared does not have " + need.join(", ") + " (functions-hub/fixAhead.js, carryAhead.js and workDone.js need them)"); process.exit(1); }
    console.log("functions-hub/shared is up to date (" + files.length + " files) and loads");
} else {
    fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
    files.forEach((f) => fs.copyFileSync(path.join(JS, f), path.join(OUT, f)));
    console.log("copied " + files.length + " files to functions-hub/shared: " + files.join(", "));
}
