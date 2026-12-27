// Builds Paint Pier's trial page: one file, OUT/index.html, with the game, its questions and styles inside. Made-up student, nothing saved.
// LIB=<folder with esbuild> node tools/arena/paint/build.mjs [out folder]
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, "../../.."), OUT = process.argv[2] || "/tmp/paint/site", es = createRequire((process.env.LIB || "/home/user/kit") + "/x.js")("esbuild");
fs.mkdirSync(OUT, { recursive: true });
const plug = { name: "site", setup(b) {
    b.onResolve({ filter: /^(https|node):/ }, (a) => ({ path: a.path, external: true }));
    b.onLoad({ filter: /data\/stdbank\// }, () => ({ contents: "export default { items: [] };", loader: "js" }));   // the sample questions are all built from templates
    b.onResolve({ filter: /\?v=\d+$/ }, (a) => ({ path: path.join(a.resolveDir, a.path.replace(/\?v=\d+$/, "")) }));
} };
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const js = (await es.build({ entryPoints: [path.join(here, "demo.js")], bundle: true, format: "esm", write: false, plugins: [plug], logLevel: "error", charset: "utf8", target: "es2022", minify: true, legalComments: "none" })).outputFiles[0].text
    .replace(/AIza[\w-]{20,}/g, "none").replaceAll("steers-class-board", "none").replaceAll("Calera Math: ", "");
// the surface pictures travel inside the page (js/coastSkin.js reads their pixels, which a page may only do for pictures of its own)
const pictured = ["skin", "relief"].reduce((t, f) => t.replaceAll("../art/coast/" + f + ".webp?v=1", "data:image/webp;base64," + fs.readFileSync(path.join(ROOT, "art/coast/" + f + ".webp")).toString("base64")), js);
const css = ["wb", "play", "padbar", "vaultplay", "arena", "wick", "paint", "crest", "crest-games"].map((n) => read("css/" + n + ".css")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const fonts = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Instrument+Sans:wght@400..700&display=swap">';
const about = '<meta name="claude:search" content="A playable preview of Paint Pier, a first-person paintball game for math class. Aim, movement and reload timing decide it. A tagged player is frozen until they answer a question on the whiteboard screen, and the paint tank refills only with a right answer. Teams or free for all against computer players. Works with a keyboard and mouse or trackpad, or by touch.">';
fs.writeFileSync(OUT + "/index.html", '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>Paint Pier preview</title>' + about + '<meta name="viewport" content="width=device-width, initial-scale=1">' + fonts + "<style>" + css + '</style></head><body class="wkon"><header class="pbar" hidden></header><main class="pmain" id="main"><section class="pcard"><p class="plead">Loading…</p></section></main><script type="module">' + pictured.replaceAll("</script", "<\\/script") + "</script></body></html>\n");
console.log(Math.round(fs.statSync(OUT + "/index.html").size / 1024) + "K");
