// The trial page's stand-in for js/soloPage.js: a made-up student, sample questions from the site's own problem templates, nothing saved or sent.
import * as C from "../../../js/paintCore.js";
import { mountPaint } from "../../../js/paintPlay.js";
import { makeQs } from "../../../js/soloQs.js";
import { bankFor } from "../../../js/gameBank.js";
import * as V from "../../../js/vaultCore.js";
import * as Buddy from "../../../js/buddy.js";
import * as RA from "../../../js/readAloud.js";
import { el, btn, mathEl, makeSfx, answerBox, confetti, toast, ordinal, fitQ } from "../../../js/playKit.js";
import { createStudentPad } from "../../../js/studentPad.js";

/* This page only: if something goes wrong on a real device, say what, so a screenshot of it tells us. */
const report = (t) => { let b = document.getElementById("oops"); if (!b) { b = document.createElement("div"); b.id = "oops"; b.style.cssText = "position:fixed;left:8px;right:8px;top:96px;z-index:99;background:#fff;color:#081B45;border-radius:10px;padding:8px 10px;font:600 12px/1.4 system-ui;pointer-events:none;white-space:pre-wrap"; document.body.append(b); } b.textContent = (b.textContent + "\n" + t).trim().slice(-600); };
addEventListener("error", (e) => report("Error: " + (e.message || "something didn't load"))); addEventListener("unhandledrejection", (e) => report("Error: " + String((e.reason && e.reason.message) || e.reason).slice(0, 200)));
for (const [k, t] of [["webglcontextlost", "The 3D picture was dropped by this device"], ["webglcontextrestored", "The 3D picture came back"]]) document.addEventListener(k, () => report(t), true);

const mem = new Map(), main = document.getElementById("main"), now = ["7.7", "7.8", "7.9"];
const store = { get: (k) => mem.get(k) || "", set: (k, v) => mem.set(k, v) };
bankFor(now, []).then((bank) => {
    const seed = 7 + Math.floor(Math.random() * 1e6), Q = makeQs({ now, old: [], cl: {}, bank, seed }), form = (q) => (q.f != null && q.f !== "" ? q.f : q.ch ? "mc" : V.answerKind(q.a) || "");
    const lk = Buddy.seedLook("Sam"), m = { no: 0, nm: "You", lk, game: "paint", status: "play", rz: 0, wk: C.fresh(Q.qs.length, seed), qs: Q.qs.map((q, i) => C.hide(q, i, form(q))) };
    const U = { ST: { code: "trial", me: { status: "play" }, uid: "me", room: { snd: true, work: false, ends: 0 } }, el, btn, mathEl, answerBox, sfx: makeSfx(() => store.get("mute") !== "1"), toast, confetti, ordinal, store, RA, pad: createStudentPad({ grow: true }), fitQ, solo: true, myLook: () => lk, seedLook: (n) => Buddy.seedLook(n), clock: null, board: () => () => {}, send: () => Promise.resolve(true), leave() {} };
    main.replaceChildren(); const g = mountPaint(U, m); main.append(g.el);
});
