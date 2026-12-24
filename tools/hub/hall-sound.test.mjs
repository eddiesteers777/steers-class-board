// The Arcade hall's sound falls silent when the hall sleeps or nobody is looking at the tab, and comes back after; and the machines' lights are told about every moment.
//   node tools/hub/hall-sound.test.mjs
import assert from "node:assert/strict"; import fs from "node:fs";
const R = new URL("../../js/", import.meta.url), store = new Map(), on = {}, listen = (t, f) => (on[t] = on[t] || new Set()).add(f), off = (t, f) => on[t] && on[t].delete(f), fire = (t) => [...(on[t] || [])].forEach((f) => f({}));
const any = () => new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : k in o ? o[k] : (o[k] = any())), set: (o, k, v) => { o[k] = v; return true; }, apply: () => any() });
let made = []; class Ac { constructor() { this.state = "running"; this.currentTime = 0; this.sampleRate = 100; this.destination = any(); made.push(this); } createBuffer(a, n) { return { getChannelData: () => new Float32Array(n) }; } async suspend() { this.state = "suspended"; } async resume() { this.state = "running"; } async close() { this.state = "closed"; } }
for (const k of ["createGain", "createDynamicsCompressor", "createBiquadFilter", "createBufferSource", "createOscillator", "createStereoPanner"]) Ac.prototype[k] = any;
const doc = { hidden: false, addEventListener: listen, removeEventListener: off, createElement: any, documentElement: any(), body: any(), head: any() };
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document = doc; globalThis.window = { AudioContext: Ac, addEventListener: listen, removeEventListener: off, matchMedia: () => ({ matches: false, addEventListener() {} }) }; globalThis.matchMedia = window.matchMedia;
const { setSound } = await import(new URL("hubCelebrate.js?v=4", R)), { makeSound } = await import(new URL("hallSound.js", R)); let n = 0; const ok = (t) => { n++; console.log("ok " + n + " - " + t); };

setSound(true); const s = makeSound(); s.set("coast", 1); assert.equal(made.length, 0); fire("pointerdown"); assert.equal(made.length, 1); const ac = made[0]; assert.equal(ac.state, "running"); ok("the sound starts at the first press");
s.rest(true); assert.equal(ac.state, "suspended"); fire("visibilitychange"); assert.equal(ac.state, "suspended"); s.rest(false); assert.equal(ac.state, "running"); ok("silent while the hall sleeps for a game, and back when it wakes");
doc.hidden = true; fire("visibilitychange"); assert.equal(ac.state, "suspended"); s.set("coast", 1); assert.equal(ac.state, "suspended"); doc.hidden = false; fire("visibilitychange"); assert.equal(ac.state, "running"); ok("silent in a tab nobody is looking at");
s.rest(true); doc.hidden = true; doc.hidden = false; fire("visibilitychange"); assert.equal(ac.state, "suspended"); ok("coming back to the tab in the middle of a game keeps it silent");
s.end(); assert.equal(ac.state, "closed"); assert.ok(Object.values(on).every((q) => !q.size)); ok("nothing left behind");
const code = fs.readFileSync(new URL("hall3d.js", R), "utf8").split("\n").map((l) => l.replace(/(^|\s)\/\/ .*$/, "")).join("\n"); assert.match(code, /glow\.at\(dock \|\| ""\); glow\.step\(dt\)/); ok("the machines' lights are not behind a comment");
