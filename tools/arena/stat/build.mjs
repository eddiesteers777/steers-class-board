// Builds one trial page with both sports, for the math made from their own game (js/statMath.js): OUT/index.html, hoops.html and kick.html (the real solo.html page, by the two games' own builders). Made-up student, nothing saved.
// LIB=<folder with esbuild> node tools/arena/stat/build.mjs [out folder]
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), OUT = process.argv[2] || "/tmp/stat/site"; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
/** "Every stop" on the trial page: each stop asks about their game, so a few can be seen in a minute. The real games keep their own times (timeOut, statTime). */
const every = (t, re) => { if (!re.test(t)) throw new Error("not found: " + re); return t.replace(re, (m) => m + 'location.hash==="#every"?true:'); };
for (const [g, re] of [["hoops", /timeOut ?= ?\(way\w*, ?score\w*, ?\w+, ?rack\w*\) ?=> ?/], ["kick", /statTime ?= ?\(\w+, ?way\w*, ?\w+, ?\w+, ?race\w*\) ?=> ?/]]) {
    const tmp = path.join(OUT, "_" + g); execFileSync(process.execPath, [path.join(here, "../" + g + "/build.mjs"), tmp], { stdio: "pipe" });
    for (const f of fs.readdirSync(tmp)) if (f === "play.html") fs.writeFileSync(path.join(OUT, g + ".html"), every(fs.readFileSync(path.join(tmp, f), "utf8"), re)); else if (f !== "index.html") fs.cpSync(path.join(tmp, f), path.join(OUT, f), { recursive: true }); fs.rmSync(tmp, { recursive: true });
}
fs.copyFileSync(here + "/index.html", OUT + "/index.html"); console.log(fs.readdirSync(OUT, { recursive: true }).join(", "));
