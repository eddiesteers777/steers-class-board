/* ==========================================
   Anchor Board — Cloudstead: still pictures of an island, for the teacher's Remote and a student's own copy. Dec 23 2026.
   One small hidden 3D view makes them all, one after another, and is let go when nothing has been asked for in a while.
   A device with no 3D gets a map from above instead.
========================================== */
import * as B from "./steadBlocks.js?v=2";
let V = null, busy = Promise.resolve(), idle = 0;
const paper = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
async function open() {
    if (V) return V; const [T, vw] = await Promise.all([import("./vendor/three.min.js?v=3"), import("./steadView.js?v=3")]), art = await vw.loadTiles(""); let v = null, land = null, cv = null;
    try { cv = paper(480, 320); cv.style.cssText = "position:fixed;left:-9999px;top:0;width:480px;height:320px"; document.body.append(cv); v = vw.makeView(T, cv, art, { small: true, sharp: 1 }); land = v.world({ w: B.W, h: B.H }); } catch (e) { if (cv) cv.remove(); }
    return (V = { v, land, cv, vw, art });
}
function rest() { clearTimeout(idle); idle = setTimeout(() => { if (V && V.v) { V.v.stop(); V.cv.remove(); } V = null; }, 45000); }
/** The camera that sees a whole island, from this many quarter turns round. */
export function stand(cam, a, turn, far = 1) { let top = B.GROUND, r = 9; for (let i = B.N - 1; i >= 0; i--) if (a[i]) { top = Math.floor(i / (B.W * B.W)); break; } const wide = cam.aspect < 1.2 ? 1.25 : 1, d = (r + Math.max(8, top * 0.62)) * 2.05 * far * wide, q = turn * Math.PI / 2 + 0.62, y = (6 + top) / 2 + 1; cam.position.set(B.MID + Math.sin(q) * d, y + d * 0.56, B.MID + Math.cos(q) * d); cam.fov = 38; cam.updateProjectionMatrix(); cam.lookAt(B.MID, y - 0.5, B.MID); }
/** A picture (a canvas) of the build in a text, or null if it isn't one. turn: quarter turns round it. */
export function picture(text, w, h, turn = 0) {
    const job = busy.then(async () => {
        const o = B.read(text); if (!o) return null; clearTimeout(idle); const X = await open(), out = paper(w, h), g = out.getContext("2d");
        if (X.v) { X.cv.style.width = w + "px"; X.cv.style.height = h + "px"; X.land.set(o.a); X.v.day(0.36); X.v.fit(); stand(X.v.cam, o.a, turn); X.v.render(0); g.drawImage(X.cv, 0, 0, w, h); }
        else { g.fillStyle = "#4C93D8"; g.fillRect(0, 0, w, h); const s = Math.floor(Math.min(w, h) / B.W), x0 = (w - s * B.W) / 2, y0 = (h - s * B.W) / 2; for (let z = 0; z < B.W; z++) for (let x = 0; x < B.W; x++) for (let y = B.H - 1; y >= 0; y--) { const id = o.a[B.at(x, y, z)]; if (!id) continue; g.drawImage(X.vw.icon(X.art, B.BLOCKS[id].t[0], s), x0 + x * s, y0 + z * s); if (y < B.GROUND + 8) { g.fillStyle = "rgba(6,14,38," + Math.min(0.4, (B.GROUND + 8 - y) * 0.03) + ")"; g.fillRect(x0 + x * s, y0 + z * s, s, s); } break; } }
        rest(); return out;
    }); busy = job.catch(() => null); return job;
}
