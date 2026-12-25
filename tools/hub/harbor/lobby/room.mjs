// The lobby by itself, drawn to picture files, with what each picture cost.
//   KIT=folder [OPTS='{"shut":{"arcade":"x"},"live":"Live notes are open","path":false,"calm":false}'] [SPOTS=1] node tools/hub/harbor/lobby/room.mjs OUTDIR NAME=WxH=WHAT ...     (KIT: see gl.mjs)
//   WHAT: room, ask or board (the three places js/lobbyPage.js stands you), or some js with L, the lobby, and run(seconds):  "L.through('arcade', () => {}); run(1)"   (with "calm": false)
import { shot, M, G, load, texMB } from "./gl.mjs";
export const AG = { title: "This week", sub: "January 11 to 15", day: "Tuesday", today: 1, lt: "I can find the unit rate from a table or graph.", steps: ["Bell ringer", "Guided notes: unit rates", "Partner practice", "Exit ticket"], note: "Quiz on Thursday", days: [{ d: "Mon", l: "Ratios and rates review" }, { d: "Tue", l: "Guided notes: unit rates" }, { d: "Wed", l: "Practice stations and review" }, { d: "Thu", l: "Quiz: ratios and unit rates", tag: "Quiz" }, { d: "Fri", l: "Graph proportional lines" }] };
export const view = (mode, W, H) => { const t = W / H <= 1 || W < 704; if (t) return mode === "ask" || mode === "board" ? { x: 0, y: 190, z: 190, pitch: 0.02, fov: 76, off: [0, 0.29] } : { z: 262, fov: 74, off: [0, 0.17] }; if (mode === "ask") return { x: 0, y: 214, z: -112 + Math.max(0, 1.6 - W / H) * 260, fov: 47, off: [0.165, -0.035] }; if (mode === "board") return { x: 0, y: 214, z: -96 + Math.max(0, 1.5 - W / H) * 220, fov: 49, off: [0, 0] }; return { z: 262, fov: Math.min(88, 66 * Math.max(1, 1.72 / (W / H))) }; };
export async function make(o = {}) { const m = await load("lobbyRoom.js"), c = document.createElement("canvas"); const t = performance.now(), L = await m.openLobby(c, Object.assign({ agenda: AG, todo: "2 to do", path: true, pet: "pe-slime", calm: true }, o)); L.ms = Math.round(performance.now() - t); return L; }
let clock = 1000; globalThis.run = (s) => { for (let i = 0; i < Math.round(s * 30); i++) { clock += 33.4; const f = globalThis.__raf; globalThis.__raf = null; if (f) f(clock); } };
const [out, ...jobs] = process.argv.slice(2), L = await make(JSON.parse(process.env.OPTS || "{}")); console.log("made in", L.ms, "ms", JSON.stringify(L.info().counts || "")); await new Promise((ok) => setTimeout(ok, 1500));   // the pictures in the frames come after the room
for (const j of jobs) {
    const i = j.indexOf("="), k = j.indexOf("=", i + 1), n = j.slice(0, i), [W, H] = j.slice(i + 1, k).split("x").map(Number), what = j.slice(k + 1), go = (m) => L.look(view(m, W, H), true); L.size(W, H, 1);
    if (/^(room|ask|board)$/.test(what)) go(what); else { go("room"); const r = new Function("L", what)(L); if (r) L.look(r, true); }
    L.shot(); M.draws = M.tris = 0; L.shot(); shot(out + "/" + n + ".jpg"); console.log(n, "draws", M.draws, "triangles", Math.round(M.tris), "error", G.gl.getError(), process.env.SPOTS ? JSON.stringify(L.spots()) : "");
}
console.log("textures", texMB().toFixed(1), "MB"); process.exit(0);
