// Draws Wickwood's pictures in a headless browser. LIB=<folder with lib.mjs> node bake.mjs [things|ground] [kind,kind]
import fs from "node:fs"; const { serve, launch } = await import((process.env.LIB || "/home/user/t") + "/lib.mjs");
const what = process.argv[2] || "all", only = (process.argv[3] || "").split(",").filter(Boolean), OUT = "/tmp/wick/"; fs.mkdirSync(OUT, { recursive: true });
const S = await serve({ "/paint/": OUT }), b = await launch(), p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", e.stack)); p.on("console", (m) => /error/.test(m.type()) && !/404/.test(m.text()) && console.log(m.text().slice(0, 600)));
await p.goto(S.base + "/tools/wickart/bake.html"); await p.waitForFunction("window.ok", null, { timeout: 15000 }); const put = (f, u) => fs.writeFileSync(OUT + f, Buffer.from(u.split(",")[1], "base64"));
if (what !== "ground") { const L = await p.evaluate("LIST"), meta = fs.existsSync(OUT + "meta.json") ? JSON.parse(fs.readFileSync(OUT + "meta.json")) : {}; for (const k of [...L.THINGS, ...L.FINDS]) { if (only.length && !only.includes(k)) continue; const r = await p.evaluate((k) => bakeThing(k), k); put("t-" + k + ".png", r.url); delete r.url; meta[k] = r; } fs.writeFileSync(OUT + "meta.json", JSON.stringify(meta)); }
if (what !== "things") { await p.evaluate("setGround()"); for (let y = 0; y < 1600; y += 400) for (let x = 0; x < 2400; x += 600) { put("g-" + x + "-" + y + ".png", await p.evaluate(([x, y]) => bakeGround(x, y, 600, 400), [x, y])); } }
await b.close(); S.close(); process.exit(0);
