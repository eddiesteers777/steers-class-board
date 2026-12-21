/* ==========================================
   Anchor Board — the lights and camera for the 3D characters (js/buddy3d.js). A studio set-up: a warm key light from the
   upper left with soft shadows, a cool light behind that edges the hair and shoulders, sky and floor light, and a small
   painted room for shiny things to reflect. One renderer for every character on the page.
========================================== */
import { rgb, mixN, smooth } from "./shape3d.js?v=1";

/** The room shiny surfaces see: a soft window on the left, a strip on the right, a pale ceiling and a navy floor. */
function room(T) {
    const W = 64, H = 32, d = new Float32Array(W * H * 4), box = (u, v, u0, u1, v0, v1, s) => smooth((u - u0) / s + 0.5) * smooth((u1 - u) / s + 0.5) * smooth((v - v0) / s + 0.5) * smooth((v1 - v) / s + 0.5);
    const floor = rgb("#33436E"), sky = rgb("#B9CDF0"), wall = rgb("#6E83B8");
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const u = (i + 0.5) / W, v = (j + 0.5) / H, k = (j * W + i) * 4, a = 3.4 * box(u, v, 0.56, 0.74, 0.58, 0.86, 0.05), b = 1.6 * box(u, v, 0.2, 0.26, 0.42, 0.9, 0.04), c = 1.4 * box(u, v, 0, 1, 0.93, 1, 0.08);
        for (let q = 0; q < 3; q++) d[k + q] = (v < 0.5 ? mixN(floor[q], wall[q], smooth(v * 2)) : mixN(wall[q], sky[q], smooth(v * 2 - 1))) * 0.75 + a * [1, 0.95, 0.88][q] + b * [0.8, 0.9, 1][q] + c * [0.95, 0.97, 1][q];
        d[k + 3] = 1;
    }
    const t = new T.DataTexture(d, W, H, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.LinearSRGBColorSpace; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
export function makeStage(T, canvas, { shadows = true } = {}) {
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setClearColor(0, 0); renderer.toneMapping = T.NoToneMapping; renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = T.PCFShadowMap; renderer.setPixelRatio(1); renderer.info.autoReset = true;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 40, 700);
    scene.environment = room(T); scene.environmentIntensity = 0.36;
    const key = new T.DirectionalLight("#FFF1DC", 2.15); key.position.set(-70, 135, 120); key.target.position.set(0, 45, 0);
    key.castShadow = shadows; key.shadow.mapSize.set(1024, 1024); const sc = key.shadow.camera; sc.left = -62; sc.right = 62; sc.top = 78; sc.bottom = -62; sc.near = 40; sc.far = 330; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.55; key.shadow.radius = 5; key.shadow.intensity = 0.62;
    const back = new T.DirectionalLight("#8FBCFF", 1.7); back.position.set(90, 80, -110);
    const warm = new T.DirectionalLight("#FFC98A", 0.8); warm.position.set(-100, 40, -90);
    scene.add(key, key.target, back, warm, new T.HemisphereLight("#DCE9FF", "#B08A78", 1.35));
    /** Make room for a picture w x h px (the canvas only grows, so switching between sizes is free). */
    function fit(w, h) { const c = renderer.domElement; if (c.width < w || c.height < h) renderer.setSize(Math.max(c.width, w), Math.max(c.height, h), false); }
    /** Draw the scene w x h px, in the canvas's bottom left corner. o: { root (turned by yaw degrees), yaw, pitch, high (units from top to bottom), up (the middle's height), side } */
    function render(w, h, o = {}) {
        fit(w, h);
        const pitch = ((o.pitch != null ? o.pitch : 7) * Math.PI) / 180, dist = (o.high || 124) / 2 / Math.tan((cam.fov * Math.PI) / 360), ty = o.up != null ? o.up : 53, tx = o.side || 0;
        cam.aspect = w / h; cam.position.set(tx, ty + Math.sin(pitch) * dist, Math.cos(pitch) * dist); cam.lookAt(tx, ty, 0); cam.near = Math.max(10, dist - 170); cam.far = dist + 220; cam.updateProjectionMatrix();
        if (o.root) o.root.rotation.y = ((o.yaw != null ? o.yaw : -24) * Math.PI) / 180;
        renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true); renderer.render(scene, cam);
    }
    /** Copy the picture just drawn onto a page canvas. */
    function copy(to, w, h) { const g = to.getContext("2d"), c = renderer.domElement; g.clearRect(0, 0, w, h); g.drawImage(c, 0, c.height - h, w, h, 0, 0, w, h); }
    function setShadows(on) { renderer.shadowMap.enabled = on; key.castShadow = on; scene.traverse((x) => { if (x.material) x.material.needsUpdate = true; }); }
    return { renderer, scene, cam, key, back, warm, render, copy, fit, setShadows };
}
