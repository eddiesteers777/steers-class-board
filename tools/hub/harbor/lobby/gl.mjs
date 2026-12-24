// The site's 3D drawn in plain node, no browser: three.js through headless-gl (by software), painted signs through @napi-rs/canvas. Used by room.mjs and view.mjs here.
//   KIT: a folder outside the repo with node_modules in it:  npm i gl@next @napi-rs/canvas @fontsource/bricolage-grotesque @fontsource/instrument-sans     ROOT: the repo (this one unless said)
// Draws, triangles and texture sizes are exact. Software times say nothing about a real Chromebook.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const HERE = path.dirname(new URL(import.meta.url).pathname), KIT = path.resolve(process.env.KIT || "."), need = createRequire(KIT + "/");
const { createCanvas: glCanvas } = need("gl"), C2 = need("@napi-rs/canvas"), { createCanvas, GlobalFonts, loadImage, Image: NImage } = C2;
export const ROOT = process.env.ROOT || path.resolve(HERE, "../../../..");
const F = KIT + "/node_modules/@fontsource/";
for (const [d, n, ws] of [["bricolage-grotesque", "Bricolage Grotesque", [500, 600, 700, 800]], ["instrument-sans", "Instrument Sans", [400, 500, 600, 700]]]) for (const w of ws) { const f = F + d + "/files/" + d + "-latin-" + w + "-normal.woff2"; if (fs.existsSync(f)) GlobalFonts.registerFromPath(f, n); }

let VW = 1366, VH = 768, DPR = 1; const listeners = new Map(), noop = () => {};
class Ev { constructor(t, o) { this.type = t; Object.assign(this, o); } preventDefault() {} stopPropagation() {} }
const elBase = (tag) => ({ tagName: tag.toUpperCase(), style: {}, dataset: {}, className: "", children: [], classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, getAttribute: () => null, removeAttribute: noop, addEventListener: noop, removeEventListener: noop, append(...a) { this.children.push(...a); }, appendChild(a) { this.children.push(a); return a; }, prepend(a) { this.children.unshift(a); }, remove: noop, getBoundingClientRect: () => ({ left: 0, top: 0, width: VW, height: VH }), setPointerCapture: noop });
export const G = { gl: null, canvas: null };
function makeCanvas() {   // one that is asked for "2d" is @napi-rs/canvas's; one asked for webgl2 is headless-gl's
    const c = createCanvas(300, 150), get = c.getContext.bind(c); let g = null; const L = {};
    const more = elBase("canvas"); for (const k of Object.keys(more)) if (!(k in c)) try { c[k] = more[k]; } catch { /* fine */ }
    const w = new Proxy(c, { get(t, k) { if (k === "getContext") return (kind, o) => { if (!/webgl/.test(kind)) return get(kind, o); if (g) return g; const gc = glCanvas(t.width, t.height); g = gc.getContext("webgl2", Object.assign({}, o, { powerPreference: "low-power" })); if (!g) throw new Error("no webgl2 here"); meter(g); G.gl = g; G.canvas = w; g.__c = gc; L.gc = gc; return g; }; if (k === "__napi") return t; if (k === "addEventListener") return (n, f) => { (L[n] = L[n] || []).push(f); }; if (k === "width" || k === "height") return L.gc ? L.gc[k] : t[k]; const v = t[k]; return typeof v === "function" ? v.bind(t) : v; }, set(t, k, v) { if ((k === "width" || k === "height") && L.gc) { L.gc[k] = v; return true; } t[k] = v; return true; } });
    return w;
}
/** Count what the driver is asked to do. */
export const M = { draws: 0, tris: 0, inst: 0, byFrame: [], tex: new Map(), bufs: 0, log: null };
const PX = { 6408: 4, 6407: 3, 6403: 1, 33319: 2 }, TYPE = { 5121: 1, 5126: 4, 5131: 2, 5125: 4 };
function meter(g) {
    if (process.env.CHIP) { const was = g.getParameter.bind(g); g.getParameter = (k) => (k === 37446 ? process.env.CHIP : was(k)); }   // pretend to be another graphics chip
    const tri = (mode, n) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? n - 2 : 0), wrap = (k, f) => { const was = process.env.NODRAW && /^draw/.test(k) ? () => {} : g[k].bind(g); g[k] = (...a) => { f(...a); if (M.off && /^draw/.test(k)) return; return was(...a); }; };
    const one = (mode, n, i = 1) => { M.draws++; M.tris += tri(mode, n) * i; if (M.log) M.log.push([tri(mode, n) * i, i]); };
    wrap("drawElements", (m, n) => one(m, n)); wrap("drawArrays", (m, f, n) => one(m, n)); wrap("drawElementsInstanced", (m, n, t, o, i) => one(m, n, i)); wrap("drawArraysInstanced", (m, f, n, i) => one(m, n, i));
    let unit = 0; const bound = {}; wrap("activeTexture", (u) => { unit = u; }); wrap("bindTexture", (t, x) => { bound[unit + ":" + t] = x; }); wrap("deleteTexture", (x) => { M.tex.delete(x); });
    const face = (t) => (t >= 34069 && t <= 34074 ? 34067 : t), rec = (t, w, h, f, mip) => { const x = bound[unit + ":" + face(t)]; if (x) { const r = M.tex.get(x) || { w, h, b: 4, mip: false, n: t === 34067 || face(t) === 34067 ? 6 : 1 }; if (w) Object.assign(r, { w: Math.max(w, r.w), h: Math.max(h, r.h), b: f }); if (mip) r.mip = true; M.tex.set(x, r); } };
    const size = (i) => ({ 32856: 4, 35907: 4, 34842: 8, 34836: 16, 33190: 4, 33321: 1,  36012: 4, 35056: 4, 33189: 2, 6408: 4, 6407: 4 }[i] || 4);
    const tex = g.texImage2D.bind(g), sub = g.texSubImage2D.bind(g), data = (s) => { const c = s && s.__napi ? s.__napi : s; if (c instanceof NImage) { const q = createCanvas(c.width, c.height), x = q.getContext("2d"); x.drawImage(c, 0, 0); return x.getImageData(0, 0, c.width, c.height); } if (c && c.getContext) { const x = c.getContext("2d"); return x.getImageData(0, 0, c.width, c.height); } return c; };
    g.texImage2D = (...a) => { if (a.length === 6) { const s = data(a[5]); if (!a[1]) rec(a[0], s.width, s.height, size(a[2])); return tex(a[0], a[1], a[2], s.width, s.height, 0, a[3], a[4], u8(s)); } if (!a[1]) rec(a[0], a[3], a[4], size(a[2])); return tex(...a); };
    g.texSubImage2D = (...a) => { if (a.length === 7) { const s = data(a[6]); return sub(a[0], a[1], a[2], a[3], s.width, s.height, a[4], a[5], u8(s)); } return sub(...a); };
    wrap("texStorage2D", (t, l, f, w, h) => { rec(t, w, h, size(f), l > 1); }); wrap("generateMipmap", (t) => rec(t, 0, 0, 4, true));
}
const u8 = (s) => (s.data instanceof Uint8ClampedArray ? new Uint8Array(s.data.buffer, s.data.byteOffset, s.data.length) : s.data);
export const texMB = () => [...M.tex.values()].reduce((n, r) => n + r.w * r.h * r.b * r.n * (r.mip ? 4 / 3 : 1), 0) / 1048576;

const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, writable: true, configurable: true });
def("window", globalThis); def("self", globalThis); def("location", { href: "http://x/", search: "", origin: "http://x" });
def("document", Object.assign(elBase("html"), { createElement: (t) => (t === "canvas" ? makeCanvas() : elBase(t)), createElementNS: (n, t) => (t === "canvas" ? makeCanvas() : elBase(t)), body: elBase("body"), head: elBase("head"), documentElement: elBase("html"), hidden: false, fonts: { load: async () => [], ready: Promise.resolve() }, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, activeElement: null }));
def("addEventListener", (t, f) => { listeners.set(t, [...(listeners.get(t) || []), f]); }); def("removeEventListener", noop); def("dispatchEvent", (e) => (listeners.get(e.type) || []).forEach((f) => f(e)));
def("matchMedia", (q) => ({ matches: false, media: q, addEventListener: noop, removeEventListener: noop })); def("requestAnimationFrame", (f) => { globalThis.__raf = f; return 1; }); def("cancelAnimationFrame", noop); def("devicePixelRatio", 1);
def("HTMLCanvasElement", class {}); def("HTMLImageElement", NImage); def("ImageBitmap", class {}); def("localStorage", { getItem: () => null, setItem: noop, removeItem: noop }); def("Path2D", C2.Path2D); def("ImageData", C2.ImageData); def("KeyboardEvent", Ev);
def("Image", class { decode() { return new Promise((ok, no) => { if (this.__napi) ok(); else { this.onload = ok; this.onerror = no; } }); } set src(u) { const f = u.startsWith("file:") ? new URL(u) : u; (async () => { const im = await loadImage(u.startsWith("data:") ? Buffer.from(u.split(",")[1], "base64") : fs.readFileSync(typeof f === "string" ? f : f.pathname)); this.__napi = im; this.width = im.width; this.height = im.height; if (this.onload) this.onload(); })().catch((e) => { if (this.onerror) this.onerror(e); }); } });
{ const D = Object.getPrototypeOf(createCanvas(1, 1).getContext("2d")), was = D.drawImage; D.drawImage = function (s, ...a) { return was.call(this, s && s.__napi ? s.__napi : s, ...a); }; const pat = D.createPattern; D.createPattern = function (s, r) { return pat.call(this, s && s.__napi ? s.__napi : s, r); }; }

{ let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }   // the same picture every time
/** Import one of the site's modules with the same ?v= the site uses, so every file shares one copy. A new file: ?v=1. */
export const load = (f, v) => { if (v == null) { const all = fs.readdirSync(ROOT + "/js").filter((x) => /^(coast|path|hall|ferry|harbor|ride|crowd|lobby|town)/.test(x)).map((x) => fs.readFileSync(ROOT + "/js/" + x, "utf8")).join(""), m = all.match(new RegExp("/" + f.replace(/[.]/g, "\\.") + "\\?v=(\\d+)")); v = m ? m[1] : 1; } return import(pathToFileURL(ROOT + "/js/" + f).href + "?v=" + v); };
/** Save what is on the canvas. */
export function shot(file) {
    const g = G.gl, w = g.drawingBufferWidth, hh = g.drawingBufferHeight, p = new Uint8Array(w * hh * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, w, hh, g.RGBA, g.UNSIGNED_BYTE, p);
    const c = createCanvas(w, hh), x = c.getContext("2d"), im = x.createImageData(w, hh); for (let y = 0; y < hh; y++) im.data.set(p.subarray((hh - 1 - y) * w * 4, (hh - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0);
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, /jpg$/.test(file) ? c.toBuffer("image/jpeg", 88) : c.toBuffer("image/png")); return c;
}
export { createCanvas, loadImage, fs, path };
