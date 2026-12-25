// Dec 17 (test corrections made by the server): the hub server (functions-hub/) scores a student's test with the very
// same code the teacher's Assignments page uses (js/assignCore.js and js/extTest.js, with everything they import), so
// the corrections it makes can't differ from the page's. A function deploys only its own folder, so this copies those
// files into functions-hub/shared/ (not kept in git: .gitignore), unchanged. deploy-hub.yml runs it before the tests
// and the deploy, and runs again whenever one of these files changes on main.
// Run: node tools/hub/share-scoring.mjs [--check]   --check: only say whether functions-hub/shared/ is up to date
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
// Dec 22: a js/ file may also import a file from data/ (js/readiness.js reads data/acap.js). It goes in functions-hub/data/, so
// "../data/acap.js" means the same thing there as it does on the site.
const from = (f) => (f.startsWith("data/") ? path.join(ROOT, f) : path.join(ROOT, "js", f)), HUB = path.join(ROOT, "functions-hub"), to = (f) => (f.startsWith("data/") ? path.join(HUB, f) : path.join(HUB, "shared", f));
export const ENTRY = ["assignCore.js", "extTest.js", "carry.js", "pathScores.js", "bellScores.js", "gameWork.js"];   // Dec 17: carry.js for op carry (carryAhead.js). Dec 22: pathScores.js for op mypath (myPath.js). Dec 23: bellScores.js for the bell ringer students start themselves (bell.js). Dec 25: gameWork.js for game work (games.js)
/** The bank files whose choices that bell ringer shows (functions-hub/bell.js bankOf), one per course. */
export const BANKS = ["g6", "g7", "g8", "alg1", "alg2", "geo", "afm", "mm", "precalc"].map((n) => "data/stdbank/" + n + ".js");

/** Every file the entry files import, following relative imports ("./x.js?v=3" is x.js). */
export function closure(entry = ENTRY) {
    const seen = new Set(), todo = entry.slice();
    while (todo.length) {
        const f = todo.pop(); if (seen.has(f)) continue;
        const src = fs.readFileSync(from(f), "utf8"); seen.add(f);
        const re = /(?:^|\n)\s*(?:import|export)\s[^;]*?\sfrom\s+["']([^"']+)["']|(?:^|\n)\s*import\s+["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g;
        let m; while ((m = re.exec(src))) {
            const spec = m[1] || m[2] || m[3];
            const d = /^\.\.\/(data\/[\w-]+\.js)(?:[?#].*)?$/.exec(spec); if (d && !f.startsWith("data/")) { if (!seen.has(d[1])) todo.push(d[1]); continue; }
            if (!spec.startsWith("./") || f.startsWith("data/")) throw new Error(f + " imports " + spec + ": the server copy only takes files from js/");
            const name = spec.slice(2).replace(/[?#].*$/, "");
            if (name.includes("/")) throw new Error(f + " imports " + spec + ": only files directly in js/");
            if (!seen.has(name)) todo.push(name);
        }
    }
    return [...seen].sort();
}

const files = closure().concat(BANKS);
if (process.argv.includes("--check")) {
    const stale = files.filter((f) => { try { return fs.readFileSync(to(f), "utf8") !== fs.readFileSync(from(f), "utf8"); } catch (e) { return true; } });
    if (stale.length) { console.error("functions-hub/shared is out of date: " + stale.join(", ") + ". Run node tools/hub/share-scoring.mjs"); process.exit(1); }
    // and the copy loads in Node with everything functions-hub/fixAhead.js, carryAhead.js and workDone.js call (no browser-only code on the way)
    const load = (f) => import(new URL("file://" + to(f))), C = await load("assignCore.js"), E = await load("extTest.js");
    const need = ["isTest", "fixAhead", "renumber", "joinEntries", "scoreRows", "finished", "fixReady", "missedByStudent", "fixDoc", "fixHold", "shownOf", "releaseDue", "resultDoc",
        "isPaper", "usesPriv", "paperEntry", "paperPlanFor", "fixMine", "fixNeed", "creditOf", "isRight", "itemAt", "skillState", "sentBack", "markOf"].filter((k) => typeof C[k] !== "function")
        .concat(["paperKeys", "paperKeysAt", "extEntries", "isExtId"].filter((k) => typeof E[k] !== "function").map((k) => "extTest." + k));
    const CY = await load("carry.js"), PS = await load("pathScores.js");
    if (typeof CY.carryFor !== "function") need.push("carry.carryFor");
    ["periodLines", "startedOf", "sign", "hasMap"].forEach((k) => { if (typeof PS[k] !== "function") need.push("pathScores." + k); });
    const BS = await load("bellScores.js"); ["stdOf", "lineFor", "setId", "putSets"].forEach((k) => { if (typeof BS[k] !== "function") need.push("bellScores." + k); });
    const GW = await load("gameWork.js"); ["cleanWork", "cleanDone", "counts", "addDone", "fits"].forEach((k) => { if (typeof GW[k] !== "function") need.push("gameWork." + k); });
    for (const b of BANKS) if (!Array.isArray(((await load(b)).default || {}).items)) need.push(b);
    if (need.length) { console.error("functions-hub/shared does not have " + need.join(", ") + " (functions-hub/fixAhead.js, carryAhead.js, workDone.js and myPath.js need them)"); process.exit(1); }
    console.log("functions-hub/shared is up to date (" + files.length + " files) and loads");
} else {
    ["shared", "data"].forEach((d) => { fs.rmSync(path.join(HUB, d), { recursive: true, force: true }); fs.mkdirSync(path.join(HUB, d), { recursive: true }); });
    fs.mkdirSync(path.join(HUB, "data/stdbank"), { recursive: true }); files.forEach((f) => fs.copyFileSync(from(f), to(f)));
    console.log("copied " + files.length + " files to functions-hub/shared: " + files.join(", "));
}
