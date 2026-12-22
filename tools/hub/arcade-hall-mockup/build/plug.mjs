import esbuild from "esbuild"; import path from "node:path";
import { fileURLToPath } from "node:url"; const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../js");
export const plug = { name: "repo", setup(b) { b.onResolve({ filter: /^@repo\// }, (a) => ({ path: path.join(REPO, a.path.slice(6)) })); b.onResolve({ filter: /^\.\.?\/.*\?v=\d+$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.replace(/\?v=\d+$/, "")) })); } };
export const bundle = (entry) => esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: "iife", minify: true, target: "es2020", plugins: [plug], logLevel: "warning", legalComments: "none", external: [] });
