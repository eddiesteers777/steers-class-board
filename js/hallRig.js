/* The room's lights and the still shadows. makeRig(T, o) -> { look(), dim(k) }. look() sets the lights; dim(k): 0 is the room as lit, 1 is the
   lights turned down while the view moves into a screen (hallGlow.js reads the same number from scene.userData.low).
   o: { S (the stage from js/stage3d.js: key, back, warm lights and setShadows), scene, ren, C }.
   Shadows are drawn once (ren.shadowMap.needsUpdate = true asks for one more), never every frame: Chromebooks.
   The main light comes from where the moon hangs in the sky (hallPlace.js), on the leaderboard's side, so shadows fall toward the door, where you
   come in and can see them. The two helpers are level with the floor: they shape the sides of things and leave no false shine on the tiles. */
import * as G from "./shape3d.js?v=2";
import { X, Z, NZ, EAST, BAYS } from "./hallStops.js?v=13";
const { rgb, D2R } = G, MAP = 1024;   // the shadow picture: big enough for a machine leg, small enough that its edges stay soft
/* az: how far right of straight ahead the main light is, in degrees (the moon's place). high: how high the main light is (degrees). dark: how deep its shadows are. soft: how soft their edge is.
   env: how much shiny things reflect. floor, tile: the same for the tiles, and their color. Then each light's color and strength (hemi: from above, from below). */
const Q = { az: 13.5, high: 50, dark: 0.94, soft: 4, env: 0.2, floor: 0.05, tile: [0.64, 0.74, 0.95], key: ["#9DBBFF", 2.6], hemi: ["#33497C", "#8FB6FF", 0.8], back: ["#7FB2FF", 0.55], warm: ["#ECE4F4", 1.6] };
export function makeRig(T, o) {
    const { S, scene } = o, hemi = scene.children.find((x) => x.isHemisphereLight), tiles = scene.children.find((x) => x.geometry && x.geometry.attributes.aGlow), sh = S.key.shadow, cam = sh.camera; let low = 0; sh.mapSize.set(MAP, MAP);
    /** Fit the shadow picture tightly round the floor and the things on it, turned so the hall's long side runs up it. */
    function fit(d) {
        const len = (v) => Math.hypot(...v), un = (v) => G.mul(v, 1 / len(v)), up = [0, 0, -1], a = un(G.cross(up, d)), b = G.cross(d, a), B = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
        for (const x of [-X - 12, (BAYS.length ? EAST : X) + 12]) for (const y of [-8, 170]) for (const z of [-NZ - 12, Z + 12]) { const p = [x, y, z], u = G.dot(p, a), v = G.dot(p, b), w = G.dot(p, d); B[0] = Math.min(B[0], u); B[1] = Math.max(B[1], u); B[2] = Math.min(B[2], v); B[3] = Math.max(B[3], v); B[4] = Math.min(B[4], w); B[5] = Math.max(B[5], w); }
        const far = B[5] + 260; S.key.position.set(...G.mul(d, far)); S.key.target.position.set(0, 0, 0); cam.up.set(0, 0, -1); cam.left = B[0]; cam.right = B[1]; cam.bottom = B[2]; cam.top = B[3]; cam.near = 10; cam.far = far - B[4] + 10; cam.updateProjectionMatrix(); return Math.max(B[1] - B[0], B[3] - B[2]) / MAP;
    }
    function look() {
        const az = Q.az * D2R, e = Q.high * D2R, dot = fit([Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)]); sh.radius = Q.soft; sh.intensity = Q.dark; sh.bias = -0.0004; sh.normalBias = 1.6 * dot;
        S.key.color.setRGB(...rgb(Q.key[0])); hemi.color.setRGB(...rgb(Q.hemi[0])); hemi.groundColor.setRGB(...rgb(Q.hemi[1])); S.back.color.setRGB(...rgb(Q.back[0])); S.warm.color.setRGB(...rgb(Q.warm[0]));
        S.back.position.set(260, 0, 40); S.warm.position.set(-190, 0, 230); const m = tiles.material; m.roughness = 0.76; m.envMap = scene.environment; m.envMapIntensity = Q.floor; m.color.setRGB(...Q.tile); dim(low); o.ren.shadowMap.needsUpdate = true;
    }
    function dim(k) { low = k; scene.userData.low = k; const q = 1 - 0.62 * k; hemi.intensity = Q.hemi[2] * q; S.key.intensity = Q.key[1] * q; S.back.intensity = Q.back[1] * q; S.warm.intensity = Q.warm[1] * q; scene.environmentIntensity = Q.env * q; }
    return { look, dim };
}
