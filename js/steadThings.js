/* ==========================================
   Anchor Board — Cloudstead: the small things that move (three.js). Dec 23 2026.
   Blocks lying about, spinning and bobbing; sand on its way down; the cracks in a block being dug; and what is in the
   student's hand. All the loose blocks are one draw however many there are, with the island's own pictures and light.
   makeThings(view) -> { loose(life, light, t), crack(box, k), hand(what), pose(...), stop() }
========================================== */
import { tiles, CLOSE } from "./steadView.js?v=2";
import { BLOCKS, boxes, at, inside } from "./steadBlocks.js?v=2";
import { ell, tube, merge, lathe, rgb, light as paler, TAU } from "./shape3d.js?v=2";

const MOST = 240, STAGES = 8, PXC = 128, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** The shape of a block when it is small: its boxes, or a thin card for a flower. */
const shapeOf = (id) => (BLOCKS[id].s === "plant" ? [[0, 0, 7.4, 16, 16, 8.6]] : BLOCKS[id].s === "post" ? [[2, 0, 6.5, 5, 16, 9.5], [11, 0, 6.5, 14, 16, 9.5], [0, 4, 7.2, 16, 7, 8.8], [0, 10, 7.2, 16, 13, 8.8]] : BLOCKS[id].s === "water" ? [[0, 0, 0, 16, 16, 16]] : boxes(id));
const shapes = BLOCKS.map((b, i) => (b ? shapeOf(i) : []));

/** The cracks: a few jagged lines from the middle, each picture with more of them and longer, chipped in like the blocks' own art. */
function cracks(T) {
    const c = document.createElement("canvas"); c.width = PXC * STAGES; c.height = PXC; const g = c.getContext("2d"); let r = 4242; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, lines = [];
    const grow = (x, y, q, n, w, from) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { q += (rnd() - 0.5) * 1.5; const s = 7 + rnd() * 8; x += Math.cos(q) * s; y += Math.sin(q) * s; p.push([x, y]); if (i > 0 && rnd() < 0.42 && w > 1.4) grow(x, y, q + (rnd() < 0.5 ? 1 : -1) * (0.8 + rnd() * 0.6), Math.ceil((n - i) * 0.8), w * 0.72, from + i * 0.085); } lines.push({ p, w, from }); };
    for (let i = 0; i < 6; i++) grow(PXC / 2 + (rnd() - 0.5) * 12, PXC / 2 + (rnd() - 0.5) * 12, (i / 6) * TAU + rnd() * 0.6, 9, 3.6, i * 0.055);
    for (let s = 0; s < STAGES; s++) {
        const k = (s + 1) / STAGES; g.save(); g.beginPath(); g.rect(s * PXC, 0, PXC, PXC); g.clip(); g.translate(s * PXC, 0); g.lineCap = "round"; g.lineJoin = "round";
        for (const [dx, dy, col, wide] of [[1.1, 1.3, "rgba(255,255,255,.5)", 0.9], [0, 0, "rgba(18,16,34,.86)", 1]]) for (const l of lines) { const n = clamp((k - l.from) / 0.085, 0, l.p.length - 1); if (n <= 0) continue; g.strokeStyle = col; g.lineWidth = l.w * wide * (0.55 + 0.6 * k); g.beginPath(); g.moveTo(l.p[0][0] + dx, l.p[0][1] + dy); for (let i = 1; i <= Math.ceil(n); i++) { const u = Math.min(1, n - i + 1), [ax, ay] = l.p[i - 1], [bx, by] = l.p[i]; g.lineTo(ax + (bx - ax) * u + dx, ay + (by - ay) * u + dy); } g.stroke(); }
        g.restore();
    }
    const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; t.premultiplyAlpha = true; return t;
}
const QUADS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** A cube from 0 to 1 that knows which way each side looks. */
function cube(T) { const p = [], n = [], q = []; QUADS.forEach((d) => { const u = [d[1], d[2], d[0]], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], b = p.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => { for (let e = 0; e < 3; e++) { p.push((d[e] + u[e] * i + v[e] * j) * 0.5 + 0.5); n.push(d[e]); } }); q.push(b, b + 1, b + 2, b, b + 2, b + 3); }); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setIndex(q); return g; }
const FACE = "vec2 f;vec2 o=tSide;vec3 q=bMin+position*bSize;if(normal.y>.5){f=q.xz;o=tTop;}else if(normal.y<-.5){f=q.xz;o=tBot;}else if(abs(normal.x)>.5)f=vec2(normal.x>0.?1.-q.z:q.z,1.-q.y);else f=vec2(normal.z<0.?1.-q.x:q.x,1.-q.y);if(bSize.z<.09&&abs(normal.z)<.5)q=vec3(.5);";

export function makeThings(V) {
    const { T, scene, U } = V;
    /* ---------- many small blocks in one draw ---------- */
    function batch(most, close) {
        const g = cube(T), at3 = (n, k) => { const b = new T.InstancedBufferAttribute(new Float32Array(most * k), k); g.setAttribute(n, b); return b; }, bMin = at3("bMin", 3), bSize = at3("bSize", 3), tTop = at3("tTop", 2), tSide = at3("tSide", 2), tBot = at3("tBot", 2), li = at3("li", 4);
        const m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true,
            vertexShader: "attribute vec3 bMin,bSize;attribute vec2 tTop,tSide,tBot;attribute vec4 li;varying vec2 vUv;varying vec4 vL;varying float vD;uniform vec2 uSize;void main(){" + FACE + "vUv=(o+clamp(f,.004,.996)*" + tiles.px.toFixed(1) + ")/uSize;vec3 n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);float s=n.y>0.?mix(.62,1.,n.y):mix(.62,.5,-n.y);s+=max(0.,dot(n,normalize(vec3(.55,.2,.36))))*.24;vL=vec4(li.xyz,s*li.w);vec4 w=modelMatrix*instanceMatrix*vec4(q-.5,1.);vec4 e=viewMatrix*w;vD=-e.z;gl_Position=projectionMatrix*e;" + (close ? CLOSE : "") + "}",
            fragmentShader: "uniform sampler2D uMap;uniform vec3 uSun,uSky,uFloor,uFog;uniform float uFar;varying vec2 vUv;varying vec4 vL;varying float vD;void main(){vec4 t=texture2D(uMap,vUv);if(t.a<.3)discard;t.rgb/=t.a;vec3 d=uSun*vL.x+uSky*vL.y+uFloor;float g=vL.z*vL.z;d+=vec3(1.18,.86,.52)*g*(1.-.62*clamp(dot(d,vec3(.34)),0.,1.));vec3 c=t.rgb*d*vL.w;float f=1.-exp(-vD*vD*uFar*uFar);gl_FragColor=vec4(mix(c,uFog,f),t.a>.85?1.:t.a);}" });
        const o = new T.InstancedMesh(g, m, most); o.count = 0; o.frustumCulled = false; scene.add(o); let n = 0; const M = o.instanceMatrix.array;
        return { o, begin() { n = 0; },
            /** One block: its middle at x, y, z, turned by q round the middle, this big. l: [sun, sky, lantern]. */
            add(id, x, y, z, q, size, l, tone = 1) { const b = BLOCKS[id], c = Math.cos(q) * size, s = Math.sin(q) * size; this.raw(id, [c, 0, -s, 0, 0, size, 0, 0, s, 0, c, 0, x, y, z, 1], l, tone, b); },
            raw(id, m16, l, tone = 1, b = BLOCKS[id]) { for (const k of shapes[id]) { if (n >= most) return; M.set(m16, n * 16); bMin.setXYZ(n, k[0] / 16, k[1] / 16, k[2] / 16); bSize.setXYZ(n, (k[3] - k[0]) / 16, (k[4] - k[1]) / 16, (k[5] - k[2]) / 16); const t = b.t.map(tiles.at); tTop.setXY(n, t[0][0], t[0][1]); tSide.setXY(n, t[1][0], t[1][1]); tBot.setXY(n, t[2][0], t[2][1]); li.setXYZW(n, l[0], l[1], l[2], b.g ? tone * 1.25 : tone); n++; } },
            end() { o.count = n; if (!n) return; for (const x of [bMin, bSize, tTop, tSide, tBot, li, o.instanceMatrix]) x.needsUpdate = true; }, stop() { g.dispose(); m.dispose(); scene.remove(o); } };
    }
    const many = batch(MOST, false), held = batch(8, true); many.o.renderOrder = 4; held.o.renderOrder = 20;
    const glow = [1, 1, 0]; function lightAt(L, x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (!L || !inside(i, j, k)) return glow; const n = at(i, j, k); return [L.sun[n], L.sky[n], L.lamp[n] / 15]; }
    /** Everything lying about and everything falling. t: seconds, for the spin and the bob. */
    function loose(life, L, t, still) {
        many.begin(); if (life) {
            for (const f of life.falls) many.add(f.id, f.x + 0.5, f.y + 0.5, f.z + 0.5, 0, 0.98, lightAt(L, f.x + 0.5, f.y + 0.6, f.z + 0.5));
            for (const d of life.drops) { const q = still ? d.spin : d.spin + t * 1.7, y = d.y + 0.2 + (still ? 0.03 : 0.05 + Math.sin(t * 2.6 + d.spin * 3) * 0.05), pop = Math.min(1, d.age / 0.12), s = 0.29 * (0.4 + 0.6 * pop) * (d.to ? Math.max(0.25, 1.15 - d.to * 0.45) : 1), l = lightAt(L, d.x, d.y + 0.2, d.z), k = d.n > 24 ? 4 : d.n > 6 ? 3 : d.n > 1 ? 2 : 1; for (let i = 0; i < k; i++) { const e = i * 2.4 + d.spin; many.add(d.k, d.x + (i ? Math.cos(e) * 0.1 : 0), y + i * 0.055, d.z + (i ? Math.sin(e) * 0.1 : 0), q + i * 0.35, s, l, 1.02); } }
        } many.end();
    }
    /* ---------- cracks ---------- */
    const tex = cracks(T), cg = cube(T), cm = new T.ShaderMaterial({ uniforms: { uC: { value: tex }, uK: { value: 0 }, uB: { value: new T.Vector3(1, 1, 1) } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        vertexShader: "varying vec2 vUv;uniform float uK;uniform vec3 uB;void main(){vec2 f=abs(normal.y)>.5?(position.xz-.5)*uB.xz:abs(normal.x)>.5?(position.zy-.5)*uB.zy:(position.xy-.5)*uB.xy;f=clamp(f+.5,.004,.996);vUv=vec2((f.x+uK)/" + STAGES + ".,f.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: "uniform sampler2D uC;varying vec2 vUv;void main(){vec4 t=texture2D(uC,vUv);if(t.a<.02)discard;gl_FragColor=vec4(t.rgb/t.a,t.a);}" }), split = [0, 1].map(() => { const o = new T.Mesh(cg, cm); o.frustumCulled = false; o.renderOrder = 3; o.visible = false; scene.add(o); return o; });
    /** Cracks over a box [x0, y0, z0, x1, y1, z1]. k: 0 to 1, how nearly it is through. Null: none. n: 0, or 1 for the mirrored one. */
    function crack(b, k, n = 0) { const o = split[n]; if (!b) { o.visible = false; return; } const e = 0.004; o.visible = true; o.position.set(b[0] - e, b[1] - e, b[2] - e); o.scale.set(b[3] - b[0] + e * 2, b[4] - b[1] + e * 2, b[5] - b[2] + e * 2); cm.uniforms.uB.value.copy(o.scale); cm.uniforms.uK.value = Math.min(STAGES - 1, Math.floor(k * STAGES)); }

    /* ---------- what is in their hand ---------- */
    const wood = rgb("#B9804A"), dark = rgb("#7A4A2B"), iron = rgb("#C9D6E8"), deep = rgb("#8FA3C2"), amber = rgb("#F2B33D");
    /** A digging tool: a round ash handle, a curved head, an amber band. */
    const pick = V.toyOf(merge([tube([[0, -0.62, 0], [0.012, -0.2, 0], [0, 0.3, 0], [0, 0.5, 0]], (u) => 0.042 + 0.008 * Math.cos(u * 6), wood, { nu: 10, nv: 10 }), ell([0, -0.63, 0], [0.055, 0.045, 0.055], dark, { nu: 10, nv: 6 }), tube([[-0.46, 0.24, 0], [-0.3, 0.385, 0], [0, 0.44, 0], [0.3, 0.385, 0], [0.46, 0.24, 0]], (u) => 0.016 + 0.052 * Math.sin(Math.PI * clamp(u, 0, 1)), (u, v) => (v > 0.5 ? iron : deep), { nu: 10, nv: 18 }), lathe([0, 0.33, 0], [[0, 0], [0.072, 0.005], [0.076, 0.1], [0.07, 0.19], [0, 0.195]], amber, { nu: 12, soft: 2 })]), true);
    const pailOf = (full) => V.toyOf(merge([lathe([0, -0.3, 0], [[0, 0], [0.2, 0.004], [0.22, 0.03], [0.3, 0.48], [0.325, 0.5], [0.325, 0.53], [0.29, 0.53], [0.275, 0.48], [0.2, 0.05], [0, 0.05]], (u, v) => (v > 0.62 ? deep : iron), { nu: 20, soft: 2 }), lathe([0, -0.3, 0], [[0.246, 0.17], [0.257, 0.172], [0.272, 0.258], [0.262, 0.26]], amber, { nu: 20 }), tube([[-0.31, 0.2, 0], [-0.27, 0.42, 0], [0, 0.55, 0], [0.27, 0.42, 0], [0.31, 0.2, 0]], 0.018, deep, { nu: 6, nv: 14 })].concat(full ? [ell([0, 0.13, 0], [0.272, 0.02, 0.272], rgb("#5FC3F2"), { nu: 18, nv: 6 }), ell([0.07, 0.15, 0.06], [0.1, 0.008, 0.05], paler(rgb("#5FC3F2"), 0.6), { nu: 10, nv: 5 })] : [])), true), pails = [pailOf(false), pailOf(true)];
    for (const o of [pick, ...pails]) { o.frustumCulled = false; o.renderOrder = 20; o.visible = false; o.matrixAutoUpdate = false; scene.add(o); }
    /** Where each thing is held, how it is turned (x, y, z), how big, and how it swings (across, forward, round). */
    const POSE = { dig: { at: [0.7, -0.4, -1], turn: [-0.5, 0.3, 0.3], size: 0.54, swing: [0.2, 0.42, 0.35] }, pail: { at: [0.68, -0.48, -1], turn: [0.1, 0.3, 0], size: 0.56, swing: [0.2, 0.5, 0] }, block: { at: [0.68, -0.5, -1], turn: [0, 0.32, 0], size: 0.32, swing: [0.24, 0.35, 0.4] }, flat: { at: [0.6, -0.46, -0.95], turn: [0, 0.4, 0], size: 0.42, swing: [0.3, 0.6, 0.4] } };
    const E = new T.Matrix4(), F = new T.Matrix4(), turnX = (q) => F.set(1, 0, 0, 0, 0, Math.cos(q), -Math.sin(q), 0, 0, Math.sin(q), Math.cos(q), 0, 0, 0, 0, 1), turnY = (q) => F.set(Math.cos(q), 0, Math.sin(q), 0, 0, 1, 0, 0, -Math.sin(q), 0, Math.cos(q), 0, 0, 0, 0, 1), turnZ = (q) => F.set(Math.cos(q), -Math.sin(q), 0, 0, Math.sin(q), Math.cos(q), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    let what = null, up = 0, next = null, had = 0;
    /**
     * Draws the hand. w: "dig", "pail0", "pail1", a block's number, or "" for nothing. swing: 1 just now, down to 0. bob: [across, up]. show: false hides it (looking from behind).
     */
    function hand(w, { swing = 0, bob = [0, 0], dt = 0, L = null, at: p = [0, 0, 0], show = true, still = false } = {}) {
        if (w !== next) next = w; if (what !== next) { up = Math.max(0, up - dt * 7); if (up <= 0 || !what) { what = next; } } else up = Math.min(1, up + dt * 6); if (still) { what = next; up = 1; }
        pick.visible = what === "dig" && show; pails[0].visible = what === "pail0" && show; pails[1].visible = what === "pail1" && show; held.begin(); if (!show || !what) { held.end(); return; }
        const l = lightAt(L, p[0], p[1], p[2]), k = (l[0] + l[1]) / 2, near = V.cam.aspect < 1 ? 0.6 : 1, s = 1 - swing, a = Math.sin(Math.sqrt(s) * Math.PI) * (swing > 0 ? 1 : 0), b = Math.sin(s * Math.PI) * (swing > 0 ? 1 : 0); had = k; V.handM.uniforms.uK.value = 0.55 + 0.45 * Math.max(k, l[2]);
        const flat = typeof what === "number" && BLOCKS[what].s === "plant", q = POSE[what === "dig" ? "dig" : typeof what !== "number" ? "pail" : flat ? "flat" : "block"], [px, py, pz] = q.at, [tx, ty, tz] = q.turn; V.cam.updateMatrixWorld(); E.copy(V.cam.matrixWorld);
        E.multiply(F.makeTranslation((px - a * q.swing[0]) * near + bob[0], py + Math.sin(Math.sqrt(s) * TAU) * (swing > 0 ? 0.07 : 0) - (1 - up) * 0.7 + bob[1], pz - b * 0.14)); E.multiply(turnX(-b * q.swing[1])); E.multiply(turnY(ty + a * q.swing[2])); E.multiply(turnX(tx)); E.multiply(turnZ(tz)); E.multiply(F.makeScale(q.size, q.size, q.size));
        if (typeof what === "number") held.raw(what, E.elements, l, 1.04); else { const o = what === "dig" ? pick : pails[what === "pail1" ? 1 : 0]; o.matrix.copy(E); o.matrixWorld.copy(E); o.matrixWorldNeedsUpdate = false; }
        held.end();
    }
    return { loose, crack, hand, POSE, get count() { return many.o.count; }, get shade() { return had; }, stop() { many.stop(); held.stop(); tex.dispose(); split.forEach((o) => scene.remove(o)); } };
}
/** A bucket for the belt, drawn flat. full: with water in it. */
export function bucketIcon(size, full) {
    const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"); g.scale(size / 32, size / 32); g.lineJoin = "round"; g.strokeStyle = "#7F93B4"; g.lineWidth = 1.8; g.beginPath(); g.arc(16, 13, 10, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
    const m = g.createLinearGradient(6, 0, 26, 0); m.addColorStop(0, "#EAF1FA"); m.addColorStop(0.45, "#C3D0E4"); m.addColorStop(1, "#8497B8"); g.fillStyle = m; g.beginPath(); g.moveTo(5.5, 12); g.lineTo(8.5, 28); g.quadraticCurveTo(16, 31, 23.5, 28); g.lineTo(26.5, 12); g.closePath(); g.fill(); g.fillStyle = "#F2B33D"; g.beginPath(); g.moveTo(7, 20); g.quadraticCurveTo(16, 23.4, 25, 20); g.lineTo(24.6, 22.6); g.quadraticCurveTo(16, 26, 7.4, 22.6); g.closePath(); g.fill();
    g.fillStyle = full ? "#3FA9E6" : "#54678A"; g.strokeStyle = "#F4F8FD"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(16, 12, 10.4, 3.6, 0, 0, TAU); g.fill(); g.stroke(); if (full) { g.fillStyle = "rgba(220,245,255,.85)"; g.beginPath(); g.ellipse(13, 11.4, 4, 0.9, 0, 0, TAU); g.fill(); }
    return c;
}

