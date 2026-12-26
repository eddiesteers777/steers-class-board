/* For tests only: runs js/kartView.js. window.kp: { g (the game), drive(seconds, how), shot(), log }. A plain driver holds the real keys' place: it sees only what a student sees of the rules. */
import { openKart } from "/js/kartView.js?v=1";
import { ROADS, U } from "/js/kartMap.js?v=1";
const q = new URLSearchParams(location.search), rank = +(q.get("rank") || 0), hand = q.has("hand"), log = { ev: [], lost: "", hud: null }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
try {
    await Promise.all(['800 40px "Bricolage Grotesque"', '700 30px "Instrument Sans"'].map((x) => document.fonts.load(x, "A"))); const t0 = performance.now();
    const g = await openKart(document.getElementById("b"), { name: "Sam", look: q.get("look") || null, manual: !hand, calm: q.has("calm"), set: { quality: rank, sound: hand }, start: q.get("start") ? JSON.parse(q.get("start")) : null, on: { ev: (l) => { for (const e of l) if (log.ev.length < 4000) log.ev.push({ ...e, at: +log.t.toFixed(2) }); }, hud: (h) => { log.hud = h; }, lost: (w) => { log.lost = w; } } }); log.ms = Math.round(performance.now() - t0); log.t = 0; let ms = 0;
    /** The plain driver on a road (or toward a place): steer, gas, brake, and a drift in long bends. */
    let at = null; function hands(how) {
        const k = g.state().k; if (how.keys) return how.keys; if (how.to) { const e = wrap(Math.atan2(how.to[0] - k.x, how.to[1] - k.z) - k.dir); return { steer: Math.max(-1, Math.min(1, e * 3)), gas: 1, brake: 0, drift: false }; }
        const r = ROADS[how.road], n = r.near(k.x, k.z, at != null && at.id === how.road ? at.s : undefined); at = { id: how.road, s: n.s }; const p = r.place(n.s + 260 + k.v * 0.42, 0), e = wrap(Math.atan2(p[0] - k.x, p[2] - k.z) - k.dir); let vm = 1e9; for (let j = 0; j < 24; j++) { const c = Math.abs(r.curv(n.s + j * 60)), v = c > 1e-5 ? 1.16 / c : 1e9; vm = Math.min(vm, Math.sqrt(Math.min(v, 1e5) ** 2 + 2 * 15 * U * j * 60)); } const st = Math.max(-1, Math.min(1, e * 3)); return { steer: st, gas: k.v < vm ? 1 : 0, brake: k.v > vm * 1.08 ? 1 : 0, drift: !!how.drift && Math.abs(r.curv(n.s + 200)) > 4e-4 && Math.abs(st) > 0.25 };
    }
    /** Some seconds of driving. draw: false leaves most pictures out, which is much faster here. */
    function drive(secs, how = {}, fps = 60) { const n = Math.round(secs * fps), gl = g.debug.ren.getContext(), names = ["drawElements", "drawElementsInstanced", "drawArrays", "drawArraysInstanced"], was = names.map((x) => gl[x]); if (!how.draw) names.forEach((x) => { gl[x] = () => {}; }); let calls = 0, tris = 0; try { for (let i = 0; i < n; i++) { if (i === n - 1) names.forEach((x, j) => { gl[x] = was[j].bind(gl); }); g.touch(hands(how)); ms += 1000 / fps; log.t += 1 / fps; g.frame(ms, 1 / fps); const f = g.info(); calls = Math.max(calls, f.calls); tris = Math.max(tris, f.tris); } } finally { names.forEach((x, j) => { gl[x] = was[j].bind(gl); }); } const s = g.state(); return { x: Math.round(s.k.x), y: Math.round(s.k.y), z: Math.round(s.k.z), v: +(s.k.v / U).toFixed(1), kind: s.k.kind, up: s.k.up, calls, tris }; }
    const shot = () => { g.frame(ms, 0); return document.querySelector("canvas").toDataURL("image/jpeg", 0.9); };
    /** Put the kart somewhere on a road. */
    const place = (id, s, v = 27) => { const r = ROADS[id], p = r.place(s, 0), d = r.dir(s), k = g.state().k; Object.assign(k, { x: p[0], y: p[1], z: p[2], yaw: Math.atan2(d[0], d[1]), v: v * U, vy: 0, gv: 0, drift: 0, boost: 0, up: true, first: true, air: 0 }); k.dir = k.yaw; at = { id, s }; g.debug.eye.cut(k, k); return s; };
    window.kp = { g, drive, shot, place, log };
} catch (e) { console.error(e.stack || String(e)); }
document.body.classList.add("ready");
