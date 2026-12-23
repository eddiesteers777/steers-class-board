// Which ?v= numbers need to go up before a branch goes live. Every file that differs from BASE gets a new number wherever it is asked for, and so does everything that asks for it.
// node tools/bump.mjs [base, usually origin/main] : prints what it would do. Add --write to do it. Run it last, on top of the newest main.
import fs from "node:fs"; import path from "node:path"; import { execSync } from "node:child_process";
const BASE = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "origin/main", WRITE = process.argv.includes("--write"), sh = (c) => execSync(c, { encoding: "utf8", maxBuffer: 1e9 });
const files = sh("git ls-files -- '*.html' 'js/*.js' 'css/*.css' 'js/vendor/*.js' sw.js").trim().split("\n").filter((f) => !f.startsWith("tools/")), changed = new Set(sh("git diff --name-only " + BASE).trim().split("\n").filter((f) => files.includes(f)));
const RE = /([\w./-]+\.(?:js|css|webp))\?v=(\d+)/g, now = Object.fromEntries(files.map((f) => [f, fs.readFileSync(f, "utf8")])), was = {}, old = (f) => (f in was ? was[f] : (was[f] = (() => { try { return sh("git show " + BASE + ":" + f + " 2>/dev/null"); } catch (e) { return ""; } })()));
const target = (from, p) => { const a = path.normalize(path.join(path.dirname(from), p)); if (now[a] != null) return a; const b = path.normalize(p); return now[b] != null ? b : a; };
const asks = {}; files.forEach((f) => { for (const m of now[f].matchAll(RE)) (asks[target(f, m[1])] ||= []).push([f, m[1], +m[2]]); });
const top = {}; files.forEach((f) => { for (const m of old(f).matchAll(RE)) { const t = target(f, m[1]); top[t] = Math.max(top[t] || 0, +m[2]); } });   // the highest number live now
const need = [...changed], done = new Set(), out = [];
while (need.length) { const f = need.pop(); if (done.has(f)) continue; done.add(f); if (!old(f)) continue; const l = asks[f] || []; if (!l.length) continue; const next = (top[f] || 0) + 1; for (const [by, p, v] of l) { if (v >= next) { if (!done.has(by)) need.push(by); continue; } out.push(by + ": " + p + " " + v + " -> " + next); now[by] = now[by].replaceAll(p + "?v=" + v, p + "?v=" + next); if (!done.has(by)) need.push(by); } }
console.log(out.join("\n")); console.log(out.length + " places, " + new Set(out.map((x) => x.split(":")[0])).size + " files"); if (WRITE) for (const f of new Set(out.map((x) => x.split(":")[0]))) fs.writeFileSync(f, now[f]);
