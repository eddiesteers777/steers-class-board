// A stand-in for js/kickScene.js, only for trying the page (tools/arena/kick/shoot.mjs FAKE=1): a flat top view drawn with WebGL's scissor, so losing the graphics is real. Dec 26 2026.
export async function openKick(canvas, o) {
    const gl = canvas.getContext("webgl2"); if (!gl) throw new Error("no 3D"); let w = o.w, h = o.h, G = null, dead = false, lost = false; canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; if (o.lost) o.lost(); });
    const box = (x, y, a, b, c) => { gl.scissor(Math.round(x), Math.round(y), Math.max(1, a), Math.max(1, b)); gl.clearColor(c[0], c[1], c[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); }, rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255); let cols = [o.home, o.away];
    return {
        kind: "3d", async warm(g) { G = g; }, cast(g) { G = g; }, cut() {}, keep() {}, idle() {}, hit() {}, colors(a, b) { cols = [a, b]; }, happened() {}, info: () => ({}), size(a, b) { w = canvas.width = a; h = canvas.height = b; }, way: (sx, sy) => [sx, -sy], project: () => [w / 2, h / 2, true],
        draw(g) { if (dead || lost) return false; const P = g.pitch, k = Math.min(w / (P.hx * 2.3), h / (P.hz * 2.6)), X = (x) => w / 2 + x * k, Y = (z) => h / 2 - z * k; gl.enable(gl.SCISSOR_TEST); box(0, 0, w, h, [0.04, 0.08, 0.2]); box(X(-P.hx), Y(P.hz), P.hx * 2 * k, P.hz * 2 * k, [0.2, 0.52, 0.24]); box(w / 2 - 1, Y(P.hz), 2, P.hz * 2 * k, [1, 1, 1]); for (const p of g.players) box(X(p.x) - 7, Y(p.z) - 7, 14, 14, rgb(cols[p.team])); box(X(g.ball.x) - 4, Y(g.ball.z) - 4, 8, 8, [1, 1, 1]); return true; },
        end() { dead = true; },
    };
}
