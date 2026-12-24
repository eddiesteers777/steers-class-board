/* ==========================================
   Anchor Board — draw only what can be seen (Dec 23 2026). The Arcade hall and the outside join their still things into a few big shapes, so there are few draws; but a big
   shape is drawn whole, even the part behind you. Here each big shape's triangles are put in order round the room (or along the way), so that whatever is in view is one run
   of them, and only that run is drawn. The number of draws stays the same or drops, the picture is the same to the dot, and nothing is made again while walking.

   onlySeen(T, how) -> { add(mesh), all(scene, skip), near(k), on(yes), info(), end() }
   how: { round: [x, z] } the middle of a room you stand in, or { line: [x, z] } the way a long place runs; both on the shape's own map. cells: how many pieces (48).
        grow: how far a shape may move in its shader (wind, a squashing cabinet), so nothing goes missing at the edge of the view.
   mesh.userData.reach: small fittings (rope, nails, brass) that nobody could make out from farther than this are left out there. near(k): all of those times k.
   behind(room): { x, z0, z1, o0, o1 }: a side room on the +x side of a wall at x, from z0 to z1, open to the rest from o0 to o1. From in there, of the rest only what shows through the opening is drawn.
   peek(cam): is any of that opening in the picture? (true when the camera is not in there)
   add() before the shape is first drawn. Until on(true) everything is drawn whole, so the first pictures still load it all; shadows are always drawn whole.
========================================== */
const FEW = 300;   // smaller than this many triangles, or a small thing: three.js leaves it out whole when it is out of view

export function onlySeen(T, { round = null, line = null, cells = 48, grow = 14 } = {}) {
    const M = new T.Matrix4(), P = new Float32Array(24), big = new Map(), small = []; let live = false, much = 1, whole = 0, drawn = 0, side = null, inside = false;
    /** What camera cam can see, as six walls on the mesh's own map. */
    function walls(cam, x) {
        const e = M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(x.matrixWorld).elements;
        for (let k = 0; k < 6; k++) { const r = k >> 1, s = k & 1 ? -1 : 1; for (let c = 0; c < 4; c++) P[k * 4 + c] = e[c * 4 + 3] + s * e[c * 4 + r]; }
    }
    /** Is this box, on the mesh's own map, within d of where the camera stands (E)? */
    const E = new T.Vector3(), close = (b, o, d) => Math.hypot(Math.max(0, b[o] - E.x, E.x - b[o + 3]), Math.max(0, b[o + 2] - E.z, E.z - b[o + 5])) < d;
    /** From inside the side room: is this box in there with you, or does the opening show it? */
    function shown(b, o) {
        const { x, z0, z1, o0, o1 } = side; if (b[o + 3] > x && b[o + 5] > z0 && b[o + 2] < z1) return true; if (b[o] > x) return false; let lo = Infinity, hi = -Infinity;
        for (const X of [b[o], Math.min(b[o + 3], x)]) for (const z of [o0, o1]) { const q = E.z + ((z - E.z) * (E.x - X)) / Math.max(1, E.x - x); lo = Math.min(lo, q); hi = Math.max(hi, q); } return b[o + 5] > lo && b[o + 2] < hi;
    }
    const enter = (cam) => { E.setFromMatrixPosition(cam.matrixWorld); inside = !!side && E.x > side.x + 14 && E.z > side.z0 && E.z < side.z1; return inside; };
    /** Any part of this box in view? b: x, y and z from, then x, y and z to. */
    function seen(b, o) { for (let k = 0; k < 24; k += 4) if (P[k] * b[o + (P[k] > 0 ? 3 : 0)] + P[k + 1] * b[o + (P[k + 1] > 0 ? 4 : 1)] + P[k + 2] * b[o + (P[k + 2] > 0 ? 5 : 2)] + P[k + 3] < 0) return false; return true; }
    /** Put a shape's triangles in order, once, and note where each piece of it begins and how much room it takes. The list is there twice, so a run can go past its end. */
    function sort(g) {
        const p = g.attributes.position.array, ix = g.index.array, N = ix.length, at = new Int32Array(N / 3), n = new Int32Array(cells + 1), box = new Float32Array(cells * 6); let lo = Infinity, hi = -Infinity;
        const key = (t) => { let x = 0, z = 0; for (let k = 0; k < 3; k++) { x += p[ix[t + k] * 3]; z += p[ix[t + k] * 3 + 2]; } return round ? Math.atan2(x / 3 - round[0], z / 3 - round[1]) : (x * line[0] + z * line[1]) / 3; };
        const K = new Float32Array(N / 3); for (let t = 0; t < N; t += 3) { const q = (K[t / 3] = key(t)); lo = Math.min(lo, q); hi = Math.max(hi, q); } if (round) { lo = -Math.PI; hi = Math.PI; }
        for (let c = 0; c < cells; c++) for (let k = 0; k < 3; k++) { box[c * 6 + k] = Infinity; box[c * 6 + 3 + k] = -Infinity; }
        for (let i = 0; i < K.length; i++) { const c = (at[i] = Math.max(0, Math.min(cells - 1, Math.floor(((K[i] - lo) / (hi - lo || 1)) * cells)))); n[c + 1] += 3; for (let v = 0; v < 3; v++) { const q = ix[i * 3 + v] * 3; for (let k = 0; k < 3; k++) { box[c * 6 + k] = Math.min(box[c * 6 + k], p[q + k] - grow); box[c * 6 + 3 + k] = Math.max(box[c * 6 + 3 + k], p[q + k] + grow); } } }
        for (let c = 0; c < cells; c++) n[c + 1] += n[c];
        const to = n.slice(), out = new (p.length / 3 < 65535 ? Uint16Array : Uint32Array)(N * 2); for (let i = 0; i < K.length; i++) { const o = to[at[i]]; to[at[i]] += 3; out[o] = out[o + N] = ix[i * 3]; out[o + 1] = out[o + N + 1] = ix[i * 3 + 1]; out[o + 2] = out[o + N + 2] = ix[i * 3 + 2]; }
        g.setIndex(new T.BufferAttribute(out, 1)); g.setDrawRange(0, N); return { n, box, N };
    }
    /** The shortest run, going round, that holds every piece in view: all of it but the longest stretch out of view. */
    function run(q, g, reach) {
        let first = -1, last = -1, gap = 0, a = 0, b = 0; for (let c = 0; c < cells; c++) { if (q.n[c + 1] === q.n[c] || !seen(q.box, c * 6) || (inside && !shown(q.box, c * 6)) || (reach && !close(q.box, c * 6, reach))) continue; if (first < 0) first = c; else if (q.n[c] - q.n[last + 1] > gap) { gap = q.n[c] - q.n[last + 1]; a = c; b = last + 1; } last = c; }
        if (first < 0) { g.drawRange.start = 0; g.drawRange.count = -1; return; }   // none of it: three.js draws nothing
        const ends = q.n[first] + q.N - q.n[last + 1]; if (ends >= gap) { g.drawRange.start = q.n[first]; g.drawRange.count = q.n[last + 1] - q.n[first]; } else { g.drawRange.start = q.n[a]; g.drawRange.count = q.n[b] + q.N - q.n[a]; }
    }
    const me = {
        add(x) {
            const g = x.geometry; if (!x.isMesh || x.isInstancedMesh || !g.index || !g.attributes.position) return x; g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox, wide = Math.max(b.x - a.x, b.z - a.z);
            if (wide < 220 || g.index.count < FEW * 3) { if (!big.has(g)) { g.computeBoundingSphere(); g.boundingSphere.radius += grow; small.push(x); if (live) x.frustumCulled = true; } return x; }
            let q = big.get(g); if (!q) big.set(g, (q = sort(g)));
            x.onBeforeRender = (r, s, cam) => { if (live) { walls(cam, x); enter(cam); const far = x.userData.reach; if (far) E.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M.copy(x.matrixWorld).invert()); run(q, g, far && far * much); } else { g.drawRange.start = 0; g.drawRange.count = q.N; } whole += q.N / 3; drawn += Math.max(0, g.drawRange.count) / 3; };
            x.onBeforeShadow = () => { g.drawRange.start = 0; g.drawRange.count = q.N; }; return x;
        },
        /** Everything still in a scene. skip(mesh): leave this one alone. */
        all(scene, skip = () => false) { scene.traverse((x) => { if (x.isMesh && !skip(x)) me.add(x); }); },
        near(k) { much = k; }, behind(room) { side = room; },
        peek(cam) { if (!enter(cam)) return true; const e = M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements; for (let k = 0; k < 6; k++) { const r = k >> 1, s = k & 1 ? -1 : 1; for (let c = 0; c < 4; c++) P[k * 4 + c] = e[c * 4 + 3] + s * e[c * 4 + r]; } return seen([side.x - 24, 0, side.o0 - 8, side.x + 24, side.top, side.o1 + 8], 0); },
        on(yes) { live = !!yes; small.forEach((x) => { x.frustumCulled = live; }); },
        /** Of the big shapes: how many triangles there were, and how many were drawn, since the last time this was asked (tests). */
        info() { const r = { shapes: big.size, small: small.length, whole, drawn }; whole = drawn = 0; return r; },
        end() { big.clear(); small.length = 0; },
    };
    return me;
}
