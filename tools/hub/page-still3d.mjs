// For page-node.mjs with WALK=1 (Dec 26, QUEUE 400): the student's page as on a computer with 3D, with nothing drawn. The Arcade hall and the walks in the park and the fair open and stand still,
// so a test can ask which one was opened, what loads with it and what leads out of it. globalThis.__walks says which: "hall alone", "hall and town" or "walk".
import fs from "node:fs"; import path from "node:path"; import { registerHooks } from "node:module"; import { fileURLToPath } from "node:url";
const JS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../js"), after = (f, name) => fs.readFileSync(path.join(JS, f), "utf8").split(name + "?v=")[1].split('"')[0];
globalThis.__walks = [];
const still = "const no = () => {}, still = (o) => new Proxy(o, { get: (t, k) => (k in t ? t[k] : k === 'then' ? undefined : no) });\n";
const hall = still + "import { STOPS } from './hallStops.js?v=" + after("hallPage.js", "hallStops.js") + "';\nexport async function openHall() { globalThis.__walks.push(STOPS.some((s) => s.id === 'town') ? 'hall and town' : 'hall alone'); return still({ room: 'hall', dock: null, inside: '', near: null, busy: false, visit: null, surface: null, info: () => ({ tier: 1 }), P: { x: 0, z: 0 } }); }\n";
const walk = still + "export async function openWalk(box, land, o) { globalThis.__walks.push('walk'); await o.begin(); return still({ at: { x: land.start.x, z: land.start.z, yaw: 0 }, going: false, info: () => ({ tier: 1 }) }); }\n";
registerHooks({
    load(url, context, next) {
        const f = url.split("?")[0];
        if (f.endsWith("/js/hall3d.js")) return { format: "module", shortCircuit: true, source: hall };
        if (f.endsWith("/js/walk3d.js")) return { format: "module", shortCircuit: true, source: walk };
        const r = next(url, context);
        return f.endsWith("/js/char3d.js") ? { ...r, source: String(r.source).replace('export const is3d = () => st === "on"', "export const is3d = () => true") } : r;
    },
});
