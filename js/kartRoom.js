/* ==========================================
   Anchor Board — the workshop round the kart in kart country's garage (Dec 27 2026, QUEUE 411). The workshop is one finished picture (art/kart/workshop.webp, painted by tools/hub/kart/garage-art.mjs), and
   only the kart on its turntable is drawn live, seen by the very camera the picture was painted with: so it costs less than the open land it replaces, and a slow Chromebook shows all of it.
     ROOM, SHEET            the painted camera and how big the pictures are. Change them here and paint again
     fitRoom(W, H, free, zoom) -> { s, x, y, w, h }     where the picture lies on a screen of W by H so that the kart stands in the middle of free ({ x, y, w, h }: what no board covers) and the picture reaches every edge (or, with the board below, a little way behind it)
     makeRoom(T, box) -> { show(on), at(W, H, free, zoom), cam, place(p) , end() }     the picture (behind the canvas) and its camera. place: where the plate is in the world, which way the room faces
     partPic(el, kind, id, tint)     puts a part's picture on a button: kind 0 kart, 1 tires, 2 engine
   In the room's own frame the kart stands at 0 on the plate, PLATE above the floor, and +z comes out of the picture. In lengths of the world: a student is 97 tall.
========================================== */
import { BODIES, WHEELS, ENGINES } from "./kartGarage.js?v=2";
/** eye, look, fov: the camera. view: its whole picture (w by h, in units of f: how far away the picture is) and the part of it that is painted (from x, y). dots: how many dots f is. */
const F = 1000, L = 520, R = 800, U = 370, D = 520, DOTS = 1700;
export const PLATE = 15.4;
export const ROOM = { eye: [30, 124, 470], look: [0, 100, -40], fov: (2 * Math.atan(D / F) * 180) / Math.PI, view: { f: F, w: 2 * R, h: 2 * D, x: R - L, y: D - U }, dots: DOTS, w: Math.round(((L + R) * DOTS) / F), h: Math.round(((U + D) * DOTS) / F) };
export const SHEET = { w: 264, h: 200 };
/** Where the kart is in the picture (its middle), and how much of it wants to be seen round it, in the picture's own units. */
const KART = (() => { const [ex, ey, ez] = ROOM.eye, [lx, ly, lz] = ROOM.look, n = Math.hypot(lx - ex, ly - ey, lz - ez), f = [(lx - ex) / n, (ly - ey) / n, (lz - ez) / n], r0 = Math.hypot(f[0], f[2]), r = [-f[2] / r0, 0, f[0] / r0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], p = [-ex, PLATE + 44 - ey, -ez], dot = (a) => a[0] * p[0] + a[1] * p[1] + a[2] * p[2]; return { x: L + (F * dot(r)) / dot(f), y: U - (F * dot(u)) / dot(f) }; })();
ROOM.at = KART.x;
export function fitRoom(W, H, free, zoom = 1) {
    const w = L + R, h = U + D, low = free.h < H - 1 ? Math.min(H, free.h + 44) : H, cx = free.x + free.w / 2, s0 = Math.max(W / w, (low / h) * 0.72, Math.min((W - cx) / (w - KART.x), free.w / 400)), s = Math.max(s0, Math.min(free.w / 545, free.h / 420)) * zoom, cy = free.y + free.h * 0.57, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    return { s, x: clamp(cx - KART.x * s, Math.min(0, W - w * s), 0), y: clamp(cy - KART.y * s, Math.min(0, low - h * s), 0), w: w * s, h: h * s };
}
export function makeRoom(T, box) {
    const img = new Image(), cam = new T.PerspectiveCamera(ROOM.fov, 1, 40, 3000), v = ROOM.view; img.className = "kt-room"; img.alt = ""; img.hidden = true; img.draggable = false; box.prepend(img);
    return {
        cam, show(on) { if (on && !img.src) img.src = new URL("../art/kart/workshop.webp?v=1", import.meta.url).href; img.hidden = !on; },
        at(W, H, free, zoom) { const q = fitRoom(W, H, free, zoom); img.style.cssText = `width:${q.w}px;height:${q.h}px;transform:translate(${q.x}px,${q.y}px)`; cam.aspect = v.w / v.h; cam.setViewOffset(v.w * q.s, v.h * q.s, v.x * q.s - q.x, v.y * q.s - q.y, W, H); cam.updateProjectionMatrix(); return q; },
        /** p: { x, y, z } the plate's middle in the world; yaw: which way the room's +z points there. */
        place(p, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), at = ([x, y, z]) => [p.x + x * c + z * s, p.y + y - PLATE, p.z - x * s + z * c]; cam.up.set(0, 1, 0); cam.position.set(...at(ROOM.eye)); cam.lookAt(...at(ROOM.look)); cam.updateMatrixWorld(); },
        end() { img.remove(); },
    };
}
const LISTS = [BODIES, WHEELS, ENGINES];
export function partPic(e, kind, id, tint) { e.style.backgroundImage = `url("${new URL(`../art/kart/parts-${tint}.webp?v=1`, import.meta.url).href}")`; e.style.backgroundPosition = `${(LISTS[kind].findIndex((q) => q.id === id) * 100) / 3}% ${kind * 50}%`; }
