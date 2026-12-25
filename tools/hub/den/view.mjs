// Takes the picture that hangs outside the board game room's windows (js/denView.js): the real town with Harbor Park built, from VIEW, with the Arcade itself left out.
//   KIT=folder node tools/hub/den/view.mjs [OUT.webp|png]     (KIT: see tools/hub/harbor/lobby/gl.mjs; about a minute by software; nothing in the repo is touched but OUT)
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.."); process.env.ROOT = HOME;
const { G: GL, createCanvas, load } = await import("../harbor/lobby/gl.mjs"), OUT = path.resolve(process.argv[2] || HOME + "/art/hall/denview.webp"), W = +(process.env.W || 2560), H = +(process.env.H || 1024), D = Math.PI / 180;
const T = await load("vendor/three.min.js"), St = await load("stage3d.js"), G3 = await load("shape3d.js"), V = await load("denView.js"), TM = await load("townMap.js"), { openTown } = await load("town3d.js"), { rgb } = G3;
const w = 512, h = 1536; globalThis.innerWidth = w; globalThis.innerHeight = h; const c = document.createElement("canvas"), S0 = St.makeStage(T, c, { shadows: false }), ren = S0.renderer; ren.setPixelRatio(1); ren.setSize(w, h, false); ren.info.autoReset = false;
const C = { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") }, town = await openTown(T, { ren, rank: 0, env: S0.scene.environment, C, calm: true, rest: async () => {}, ink: async (q) => { while (!q.work(Infinity)); }, now: () => new Date(2027, 0, 12, 10, 10) });
{ const [x, z] = TM.toHall(-694, -900); for (let i = 0; i < 4; i++) town.tick(0.5, 7, { x, y: 94, z, yaw: 0, pitch: 0 }, { here: true, open: [], aspect: 1.7, inside: false, dock: false }); for (let i = 0; town.info().park.state !== "ready"; i++) { if (i > 40000) throw new Error("the park was not built: " + town.info().park.state); await new Promise((r) => setTimeout(r, 5)); } }
/** The Arcade's own pieces: everything still that lies within its walls. */
const [ax, az] = [Math.min(TM.ARCADEBOX.x0, TM.BAYBOX.x0) - 60, TM.BAYBOX.z0 - 60], bx = TM.ARCADEBOX.x1 + 130, bz = TM.ARCADEBOX.z1 + 130, house = []; town.scene.updateMatrixWorld(true); town.scene.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.position) return; m.geometry.computeBoundingBox(); const { min: a, max: b } = m.geometry.boundingBox; if (a.x > ax && b.x < bx && a.z > az && b.z < bz && b.y < 2000 && b.x - a.x > 60) house.push(m); }); console.log("left out:", house.length, "pieces of the Arcade");
const cam = new T.PerspectiveCamera(60, w / h, 6, 24000), HF = 22, VF = 2 * Math.atan(Math.tan((HF / 2) * D) * (h / w)) / D; cam.fov = VF; cam.updateProjectionMatrix(); cam.position.set(V.VIEW.x, V.VIEW.y, V.VIEW.z);
const cv = createCanvas(W, H), g = cv.getContext("2d"), im = g.createImageData(W, H), p = new Uint8Array(w * h * 4), v = new T.Vector3(), SS = 2, done = new Uint8Array(W * H); let left = W * H;
const P = { x: V.VIEW.x, y: V.VIEW.y, z: V.VIEW.z, yaw: -Math.PI / 2, pitch: 0 };
for (const pc of [5, -36, 46]) for (let a = -76; a <= 77; a += HF - 5) {
    const l = V.aim(a, pc); cam.up.set(0, 1, 0); cam.lookAt(V.VIEW.x + l[0] * 100, V.VIEW.y + l[1] * 100, V.VIEW.z + l[2] * 100); cam.updateMatrixWorld(true); P.yaw = Math.atan2(-l[0], -l[2]); P.pitch = pc * D;
    // stand just outside the wall as far as what is drawn goes: from in there the building would hide the park
    const at = { ...P, x: 800 }; for (let i = 0; i < 2; i++) town.tick(0.13, 7.3, at, { here: true, open: [], aspect: 1.8, inside: false, dock: false }); house.forEach((m) => { m.visible = false; }); town.scene.updateMatrixWorld(true); if (town.only.begin) town.only.begin(cam); ren.setClearColor(0x88aadd, 1); ren.render(town.scene, cam); ren.render(town.scene, cam); GL.gl.readPixels(0, 0, w, h, GL.gl.RGBA, GL.gl.UNSIGNED_BYTE, p); let n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (done[i]) continue; const sum = [0, 0, 0]; let ok = true;
        for (let sx = 0; sx < SS && ok; sx++) for (let sy = 0; sy < SS && ok; sy++) { const d = V.aim(V.turn((x + (sx + 0.5) / SS) / W), V.climb(1 - (y + (sy + 0.5) / SS) / H)); if (d[0] * l[0] + d[1] * l[1] + d[2] * l[2] < 0.55) { ok = false; break; } v.set(V.VIEW.x + d[0] * 1000, V.VIEW.y + d[1] * 1000, V.VIEW.z + d[2] * 1000).project(cam); if (Math.abs(v.x) > 0.985 || Math.abs(v.y) > 0.985) { ok = false; break; } const X = (v.x * 0.5 + 0.5) * w - 0.5, Y = (v.y * 0.5 + 0.5) * h - 0.5, q = Math.floor(X), r = Math.floor(Y), fx = X - q, fy = Y - r, A = (r * w + q) * 4, B = A + w * 4; for (let k = 0; k < 3; k++) sum[k] += (p[A + k] * (1 - fx) + p[A + 4 + k] * fx) * (1 - fy) + (p[B + k] * (1 - fx) + p[B + 4 + k] * fx) * fy; }
        if (!ok) continue; for (let k = 0; k < 3; k++) im.data[i * 4 + k] = sum[k] / (SS * SS); im.data[i * 4 + 3] = 255; done[i] = 1; left--; n++;
    }
    console.log("strip", pc, a, n, "left", left);
}
if (left > W * H * 0.001) throw new Error(left + " places of the picture were never drawn");
g.putImageData(im, 0, 0); fs.writeFileSync(OUT, /webp$/.test(OUT) ? cv.toBuffer("image/webp", 78) : cv.toBuffer("image/png")); console.log(OUT, fs.statSync(OUT).size); process.exit(0);
