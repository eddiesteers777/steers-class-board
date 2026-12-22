/* ==========================================
   Anchor Board — draws the 3D solids (js/solidCore.js solScene) on a canvas, two ways from one camera:
   makeGl()     with three.js: smooth shading, real depth, glass
   makeFlat()   with the plain canvas, for a screen with no 3D graphics: the same solid, still turning, sliced, unfolded
                and filled, with simpler shading
   Nothing runs between moves: a picture is drawn when something changes, never on a loop.
========================================== */
const DEG = Math.PI / 180, FOV = 24, TAN = Math.tan((FOV * DEG) / 2);
const mix = (a, b, t) => a + (b - a) * t;

/** Where a point of the solid goes, turned by yaw then pitch. */
function turner(yaw, pitch) {
    const cy = Math.cos(yaw * DEG), sy = Math.sin(yaw * DEG), cp = Math.cos(pitch * DEG), sp = Math.sin(pitch * DEG);
    return (q) => { const x = q[0] * cy + q[2] * sy, z = -q[0] * sy + q[2] * cy; return [x, q[1] * cp - z * sp, q[1] * sp + z * cp]; };
}
/** The camera for a scene on a w x h canvas: { rot, off: each object's place, dist, put(object, point) -> [x, y, depth, px per unit] }. */
export function camera(sc, yaw, pitch, w, h) {
    const rot = turner(yaw, pitch), asp = w / h, R = sc.fit.R, c0 = rot(sc.fit.c), m = sc.flat || 0;
    let cx = c0[0], cy = c0[1], hx = sc.fit.wide || R * 0.94, hy = R * 0.94, near = R * 0.55;
    if (m > 0) {   // a net spreads out, so fit what is really there
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z1 = -Infinity;
        sc.objs[0].polys.forEach((P) => P.p.forEach((q) => { const r = rot(q); if (r[0] < x0) x0 = r[0]; if (r[0] > x1) x1 = r[0]; if (r[1] < y0) y0 = r[1]; if (r[1] > y1) y1 = r[1]; if (r[2] > z1) z1 = r[2]; }));
        cx = mix(cx, (x0 + x1) / 2, m); cy = mix(cy, (y0 + y1) / 2, m); hx = mix(hx, (x1 - x0) / 2, m); hy = mix(hy, (y1 - y0) / 2, m); near = mix(near, z1, m);
    }
    const pad = Math.max(24, Math.min(w, h) * (0.085 + 0.04 * m)), kx = w / (w - 2 * pad), ky = h / (h - 2 * pad);   // room for the size labels round the edge
    const dist = Math.max((hx / asp) * kx, hy * ky) / TAN + near * 0.6, f = h / 2 / TAN;
    const off = sc.objs.map((o) => [o.at[0] - cx, o.at[1] - cy, 0]);
    return { rot, off, dist, w, h, put: (i, q) => { const r = rot(q), k = f / (dist - r[2] - off[i][2]); return [w / 2 + (r[0] + off[i][0]) * k, h / 2 - (r[1] + off[i][1]) * k, r[2], k]; } };
}
/** The colors, from the panel's own style (so they follow the teacher's scheme): [r, g, b] 0 to 1. */
export function colorsOf(el) {
    const cs = getComputedStyle(el), g = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); g.canvas.width = g.canvas.height = 1;
    const rd = (v, d) => { g.clearRect(0, 0, 1, 1); g.fillStyle = d; const s = String(v || "").trim(); if (s) g.fillStyle = s; g.fillRect(0, 0, 1, 1); const p = g.getImageData(0, 0, 1, 1).data; return [p[0] / 255, p[1] / 255, p[2] / 255]; };
    const pr = (n, d) => { el.style.setProperty("outline-color", "var(" + n + "," + d + ")"); const c = rd(getComputedStyle(el).outlineColor, d); el.style.removeProperty("outline-color"); return c; };
    const ink = rd(cs.color, "#F4F8FF"), light = ink[0] + ink[1] + ink[2] > 1.5, a = pr("--mt-acc", "#3F7FE0"), to = (c, t, k) => c.map((v, i) => mix(v, t[i], k)), lum = 0.3 * a[0] + 0.59 * a[1] + 0.11 * a[2];
    const main = lum < 0.42 && light ? to(a, [1, 1, 1], 0.42 - lum) : a, amber = [0.949, 0.702, 0.239];
    return { ink, a: main, b: to([0.25, 0.78, 0.72], main, 0.18), c: amber, cut: amber, a2: to(main, [1, 1, 1], 0.38), deep: main.map((v) => v * 0.42), light, key: [ink, main].join() };
}
const colOf = (C, P) => { const c = C[P.c] || C.a; return P.dim ? c.map((v, i) => mix(v, C.light ? [0.16, 0.24, 0.42][i] : [0.84, 0.88, 0.94][i], 0.62)) : c; };
const flatN = (p) => { let x = 0, y = 0, z = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

/* ---------- with three.js ---------- */
export function makeGl(T, cv, onLost) {
    const gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "low-power" });
    gl.setClearColor(0, 0); gl.outputColorSpace = T.SRGBColorSpace;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 0.1, 1000); let dead = false;
    scene.add(new T.HemisphereLight("#FFFFFF", "#5B6E96", 1.75));
    const key = new T.DirectionalLight("#FFF6E8", 2.1); key.position.set(-5, 9, 8); const rim = new T.DirectionalLight("#9CC4FF", 0.9); rim.position.set(7, 3, -6); scene.add(key, key.target, rim, rim.target);
    const lost = (e) => { e.preventDefault(); dead = true; onLost(); }; cv.addEventListener("webglcontextlost", lost);
    const glassy = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a = mix(diffuseColor.a, min(0.72, diffuseColor.a * 4.5), pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0));\n#include <opaque_fragment>"); }; return m; };   // glass is clearer face on and brighter at its edge
    const Std = (o) => new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.42, metalness: 0.02, side: T.DoubleSide }, o));
    const M = {
        solid: Std({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
        cap: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
        back: glassy(Std({ transparent: true, depthWrite: false, side: 1 })), front: glassy(Std({ transparent: true, depthWrite: false, side: 0 })),
        line: new T.MeshBasicMaterial({ vertexColors: true }), soft: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
        over: new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false }),
    };
    const sz = 64, px = new Uint8Array(sz * sz * 4); for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) { const d = Math.hypot(x - 31.5, y - 31.5) / 31.5; px[(y * sz + x) * 4 + 3] = Math.round(150 * Math.pow(Math.max(0, 1 - d), 1.6)); }
    const tex = new T.DataTexture(px, sz, sz, T.RGBAFormat); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
    const shade = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide });
    const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), rig = [];
    const rigOf = (i) => { if (!rig[i]) { const g = new T.Group(), turn = new T.Group(); g.add(turn); turn.rotation.order = "XYZ"; scene.add(g); const parts = {}; [["floor", shade, 0], ["solid", M.solid, 1], ["cap", M.cap, 1], ["line", M.line, 2], ["back", M.back, 3], ["soft", M.soft, 4], ["front", M.front, 5], ["over", M.over, 6]].forEach(([k, m, r]) => { const x = new T.Mesh(new T.BufferGeometry(), m); x.renderOrder = r; x.frustumCulled = false; turn.add(x); parts[k] = x; }); rig[i] = { g, turn, parts }; } return rig[i]; };
    /** Fill one mesh with triangles: pos, normal, color with alpha. */
    const put = (mesh, B, uv) => { const G = new T.BufferGeometry(); mesh.geometry.dispose(); mesh.geometry = G; mesh.visible = B.p.length > 0; if (!mesh.visible) return; G.setAttribute("position", new T.Float32BufferAttribute(B.p, 3)); if (B.n) G.setAttribute("normal", new T.Float32BufferAttribute(B.n, 3)); if (B.c) G.setAttribute("color", new T.Float32BufferAttribute(B.c, 4)); if (uv) G.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); };
    const bin = () => ({ p: [], n: [], c: [] });
    /** An edge as a thin rod, so it is thick enough to see from the back row (a GPU line is always 1 pixel). */
    const rod = (B, a, b, r, c, o) => {
        let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(d[0], d[1], d[2]); if (l < 1e-9) return; d = d.map((v) => v / l);
        const h = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let u = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]]; const ul = Math.hypot(u[0], u[1], u[2]); u = u.map((v) => v / ul); const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
        const e = r * 0.5, A = a.map((v, j) => v - d[j] * e), E = b.map((v, j) => v + d[j] * e), P = [];
        for (let i = 0; i < 6; i++) { const t = (i * Math.PI) / 3, x = Math.cos(t) * r, y = Math.sin(t) * r; P.push([u[0] * x + w[0] * y, u[1] * x + w[1] * y, u[2] * x + w[2] * y]); }
        for (let i = 0; i < 6; i++) { const q = P[i], s = P[(i + 1) % 6]; [[A, q], [E, q], [E, s], [A, q], [E, s], [A, s]].forEach(([z, v]) => { B.p.push(z[0] + v[0], z[1] + v[1], z[2] + v[2]); B.c.push(c[0], c[1], c[2], o); }); }
    };
    function load(sc, C, thick) {
        sc.objs.forEach((ob, i) => {
            const R = rigOf(i), B = { solid: bin(), cap: bin(), glass: bin(), line: bin(), soft: bin(), over: bin() };
            ob.polys.forEach((P) => {
                const c = colOf(C, P).map(lin), X = P.cap || P.c === "cut" ? B.cap : P.o < 1 ? B.glass : B.solid, fn = P.n ? null : flatN(P.p);
                for (let k = 1; k < P.p.length - 1; k++) [0, k, k + 1].forEach((j) => { const q = P.p[j], n = fn || P.n[j]; X.p.push(q[0], q[1], q[2]); X.n.push(n[0], n[1], n[2]); X.c.push(c[0], c[1], c[2], P.o); });
            });
            ob.lines.forEach((L) => { const c = (C[L.c] || C.ink).map(lin), X = L.over ? B.over : L.o < 0.9 ? B.soft : B.line; for (let k = 0; k < L.p.length - 1; k++) rod(X, L.p[k], L.p[k + 1], thick * (L.w || 1), c, L.o); });
            delete B.line.n; delete B.soft.n; delete B.over.n;
            put(R.parts.solid, B.solid); put(R.parts.cap, B.cap); put(R.parts.back, B.glass); put(R.parts.front, B.glass); put(R.parts.line, B.line); put(R.parts.soft, B.soft); put(R.parts.over, B.over);
            const F = ob.floor, r = F ? F.r * 1.5 : 0, y = F ? F.y - thick * 1.5 : 0; put(R.parts.floor, F ? { p: [-r, y, r, r, y, r, r, y, -r, -r, y, r, r, y, -r, -r, y, -r] } : { p: [] }, [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
            if (F) R.fo = F.o == null ? 1 : F.o;
        });
        rig.forEach((R, i) => { R.g.visible = i < sc.objs.length; });
    }
    let W = 0, H = 0, was = null, wasC = "";
    return {
        gl: true,
        draw(sc, cm, C, yaw, pitch) {
            if (dead) return;
            const ratio = Math.min(2, window.devicePixelRatio || 1); if (W !== cm.w || H !== cm.h) { W = cm.w; H = cm.h; gl.setPixelRatio(ratio); gl.setSize(W, H, false); }
            const thick = (cm.dist * TAN / cm.h) * Math.max(3, cm.h / 130);   // about the same width on the screen whatever the solid's size
            if (was !== sc || wasC !== C.key) { load(sc, C, thick); was = sc; wasC = C.key; }
            sc.objs.forEach((o, i) => { const R = rig[i]; R.g.position.set(...cm.off[i]); R.turn.rotation.set(pitch * DEG, yaw * DEG, 0); shade.opacity = (R.fo || 0) * Math.max(0, Math.min(1, pitch / 14)); });
            cam.aspect = W / H; cam.near = Math.max(0.05, cm.dist * 0.2); cam.far = cm.dist * 3; cam.position.set(0, 0, cm.dist); cam.updateProjectionMatrix(); gl.render(scene, cam);
        },
        stop() { dead = true; cv.removeEventListener("webglcontextlost", lost); try { rig.forEach((R) => Object.values(R.parts).forEach((x) => x.geometry.dispose())); gl.dispose(); } catch { /* the graphics are gone already */ } },
    };
}

/* ---------- with the plain canvas ---------- */
export function makeFlat(cv) {
    const g = cv.getContext("2d"), css = (c, o) => "rgba(" + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(",") + "," + o + ")", sun = [-0.38, 0.68, 0.62];
    return {
        gl: false,
        draw(sc, cm, C) {
            const ratio = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cm.w * ratio), h = Math.round(cm.h * ratio); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
            g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, cm.w, cm.h); g.lineJoin = g.lineCap = "round";
            const px = Math.max(1.6, cm.h / 170);
            sc.objs.forEach((ob, i) => {
                const list = [], path = (pts, shut) => { g.beginPath(); pts.forEach((q, k) => (k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); if (shut) g.closePath(); };
                ob.polys.forEach((P) => {
                    const pts = P.p.map((q) => cm.put(i, q)); let a = 0; pts.forEach((q, k) => { const r = pts[(k + 1) % pts.length]; a += q[0] * r[1] - r[0] * q[1]; }); const front = a < 0;   // the screen's y runs down
                    const n = cm.rot(P.n ? P.n.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]) : flatN(P.p)), l = Math.hypot(n[0], n[1], n[2]) || 1, d = ((n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]) / l) * (front ? 1 : -1), lit = P.cap ? 1 : 0.62 + 0.42 * Math.max(0, d);
                    list.push({ z: pts.reduce((s, q) => s + q[2], 0) / pts.length - (P.o < 1 ? 0 : 1e-3), go() { path(pts, true); const col = css(colOf(C, P).map((v) => v * lit + (lit > 1 ? lit - 1 : 0)), P.o < 1 ? P.o * 0.8 : 1); g.fillStyle = col; g.fill(); if (P.o === 1) { g.strokeStyle = col; g.lineWidth = 1.4; g.stroke(); } } });
                });
                ob.lines.forEach((L) => { for (let k = 0; k < L.p.length - 1; k++) { const a = cm.put(i, L.p[k]), b = cm.put(i, L.p[k + 1]); list.push({ z: (a[2] + b[2]) / 2 + (L.over ? 1e6 : sc.fit.R * 0.02), go() { path([a, b]); g.strokeStyle = css(C[L.c] || C.ink, L.o); g.lineWidth = px * (L.w || 1); g.stroke(); } }); } });
                list.sort((a, b) => a.z - b.z).forEach((x) => x.go());
            });
        },
        stop() {},
    };
}
