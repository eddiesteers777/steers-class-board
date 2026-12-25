// The lobby's trial page in one folder, to look at away from the repo:   ESBUILD=path/to/esbuild node tools/hub/harbor/lobby/build.mjs OUT
// OUT/index.html, OUT/js/lobby.js and what they load, in the same places as on the site.
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../../../.."), OUT = path.resolve(process.argv[2] || "/tmp/lobby-page"); fs.mkdirSync(OUT + "/js", { recursive: true });
execFileSync(process.env.ESBUILD || "esbuild", [HERE + "/bench.js", "--bundle", "--format=esm", "--charset=utf8", "--minify-whitespace", "--legal-comments=eof", "--outfile=" + OUT + "/js/lobby.js"], { stdio: "inherit" });
fs.writeFileSync(OUT + "/index.html", fs.readFileSync(HERE + "/index.html", "utf8").replace('src="bench.js"', 'src="js/lobby.js"'));
for (const f of ["css/hall.css", "css/lobby.css", "brand/logo.svg", ...["lobbyview.webp", "town.webp", "ferry.webp", "ward.webp", "arcade.webp", "lobbyskin.webp", "lobbylight.webp", "lobbypoints.png", "lobbyreef.png", "lobbyreefskin.webp", "lobbyfish.webp"].map((x) => "art/harbor/" + x)]) { fs.mkdirSync(path.dirname(OUT + "/" + f), { recursive: true }); fs.copyFileSync(ROOT + "/" + f, OUT + "/" + f); } console.log(OUT);
