// A stand-in for js/snapScene.js, only for trying the page (tools/arena/snap/fake/shoot.mjs FAKE=1): boxes on a flat field in a simple view from behind, drawn with WebGL's scissor, so losing the graphics is real. Dec 27 2026.
export async function openSnap(canvas, o) {
    const gl = canvas.getContext("webgl2"); if (!gl) throw new Error("no 3D"); let w = o.w, h = o.h, cx = -900, dead = false, lost = false, cols = [o.home, o.away]; canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; if (o.lost) o.lost(); });
    const box = (x, y, a, b, c) => { gl.scissor(Math.round(x), Math.round(h - y - b), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); gl.clearColor(c[0], c[1], c[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); }, rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
    /* a camera 720 up and 1050 behind, looking 27 degrees down */
    const P = ([x, y, z]) => { const dx = x - cx, dy = y - 720, c = Math.cos(0.47), s = Math.sin(0.47), d = dx * c - dy * s, u = dx * s + dy * c, f = Math.min(h, w * 1.1) * 1.05; return [w / 2 + (z / Math.max(1, d)) * f, h / 2 - (u / Math.max(1, d)) * f, d > 60]; };
    return {
        kind: "3d", async warm() {}, cast() {}, cut() {}, keep() {}, idle() {}, hit() {}, colors(a, b) { cols = [a, b]; }, happened() {}, info: () => ({}), lens: { copy() {} }, size(a, b) { w = canvas.width = a; h = canvas.height = b; }, way: (sx, sy) => [sy, sx], project: P,
        draw(g, dt) { if (dead || lost) return false; const t = (g.state === "live" ? g.ball.x : g.los) - 1050; cx += (t - cx) * Math.min(1, dt * 5); gl.enable(gl.SCISSOR_TEST); box(0, 0, w, h, [0.05, 0.1, 0.24]); const top = P([3300, 0, 0])[1]; box(0, top, w, h - top, [0.18, 0.46, 0.24]); for (let y = -50; y <= 50; y += 5) { const [, py, ok] = P([y * 55, 0, 0]); if (ok) box(0, py, w, y % 10 ? 1 : 2, [0.8, 0.9, 0.82]); } for (const [x, c] of [[g.los, [0.3, 0.6, 1]], [g.mark, [1, 0.8, 0.3]]]) { const q = P([x, 0, 0]); if (q[2]) box(0, q[1] - 1, w, 4, c); } for (const p of g.players.slice().sort((a, b) => b.x - a.x)) { const a = P([p.x, 0, p.z]), b = P([p.x, 122, p.z]); if (a[2]) box(a[0] - (a[1] - b[1]) / 5, b[1], (a[1] - b[1]) / 2.5, a[1] - b[1], rgb(cols[p.team])); } return true; },
        end() { dead = true; },
    };
}
