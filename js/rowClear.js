/* ==========================================
   Anchor Board — Block Drop's row clear (Dec 22 2026; Eddie: "a cool animation of the row disappear when they achieve that").
   The full row lights up, bursts from the middle out into pieces of its own colors, and the blocks above fall and settle.
   More rows at once, a bigger show. Drawn on one canvas over the grid; the grid's own squares wait underneath, hidden,
   until the blocks have landed. It is only a picture: the rules (js/arcadeBoards.js dropLand) have already cleared the rows.

   rowClear({ g, w, h, landed, t, cleared, pts, colors, reduce, onGrid }) -> { el, live(), stop() }
   g: the rows before the piece landed; landed + t: where it landed and its letter; cleared: the full rows; onGrid: the
   blocks are down, show the real grid again.
========================================== */
const POP = 120, STEP = 34, GONE = 170, FALL0 = 400, FALL = 260, END = 1250;
const outBounce = (p) => (p < 0.7 ? (p / 0.7) ** 2 : 1 - 0.09 * Math.sin(((p - 0.7) / 0.3) * Math.PI));
const mid = (x, w) => Math.abs(x - (w - 1) / 2);

export function rowClear(o) {
    const el = document.createElement("canvas"); el.className = "bd-clr"; el.setAttribute("aria-hidden", "true");
    const c = el.getContext("2d"), rows = o.g.map((r) => r.split("")), full = new Set(o.cleared), big = o.cleared.length; o.landed.forEach(([x, y]) => { rows[y][x] = o.t; });
    const drop = rows.map((_, y) => o.cleared.filter((r) => r > y).length), popped = new Set(), bits = [], showAt = o.reduce ? 260 : FALL0 + FALL + 20; let t0 = 0, last = 0, shown = false, raf = 0, dead = false;
    const midY = (Math.min(...o.cleared) + Math.max(...o.cleared) + 1) / 2;
    function burst(x, y, s, col) {
        const out = (x - (o.w - 1) / 2) / o.w, n = big > 2 ? 8 : 6;
        for (let i = 0; i < n; i++) bits.push({ x: (x + Math.random()) * s, y: (y + Math.random()) * s, vx: (out * 14 + (Math.random() - 0.5) * 9) * s, vy: (-4 - Math.random() * (8 + big * 2)) * s, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, z: s * (0.16 + Math.random() * 0.26), life: 0.55 + Math.random() * 0.45, age: 0, col: Math.random() < 0.22 ? "#FFF6DC" : col });
    }
    function block(x, y, s, col, a = 1, k = 1) { const z = (s - 2) * k; c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.roundRect(x * s + (s - z) / 2, y * s + (s - z) / 2, z, z, Math.min(3 * k, z / 2)); c.fill(); }
    function frame(now) {
        if (dead) return; if (!t0) { t0 = last = now; } const t = now - t0, dt = Math.min(0.05, (now - last) / 1000); last = now;
        const grid = el.previousElementSibling, dpr = Math.min(2, window.devicePixelRatio || 1);
        if (grid && grid.offsetWidth) {   // the page may be drawn again while this runs: measure where the grid is now
            const pad = 56, W = grid.offsetWidth + pad * 2, H = grid.offsetHeight + pad * 2; if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); el.style.width = W + "px"; el.style.height = H + "px"; }
            const s = (grid.clientWidth - 8 + 2) / o.w, shake = !o.reduce && big > 1 && t > POP && t < 420 ? Math.sin(t / 14) * (big - 1) * 1.4 * (1 - (t - POP) / 300) : 0;
            c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.translate(pad + 5, pad + 5 + shake);
            if (!shown) {
                const f = o.reduce ? 0 : Math.max(0, Math.min(1, (t - FALL0) / FALL)), e = f ? outBounce(f) : 0;
                rows.forEach((row, y) => row.forEach((ch, x) => {
                    if (ch === ".") return; const col = o.colors[ch] || "#fff"; if (!full.has(y)) { block(x, y + drop[y] * e, s, col); return; }
                    if (o.reduce) { block(x, y, s, col, Math.max(0, 1 - t / 240)); return; }
                    const at = POP + mid(x, o.w) * STEP, p = (t - at) / GONE;
                    if (p < 0) { block(x, y, s, col); block(x, y, s, "#FFFFFF", Math.min(0.92, (t / POP) * 0.92)); return; }
                    if (!popped.has(x + "," + y)) { popped.add(x + "," + y); burst(x, y, s, col); }
                    if (p < 1) block(x, y, s, "#FFF6DC", 1 - p, 1 + p * 0.75);
                }));
            }
            if (!o.reduce) {
                const g = (t - POP * 0.5) / 430;   // the beam: a bright line through each row that opens out and thins away
                if (g > 0 && g < 1) { c.globalCompositeOperation = "lighter"; o.cleared.forEach((y) => { const hw = o.w * s * (0.15 + 0.62 * Math.min(1, g * 1.7)), h = s * (1.5 * (1 - g) + 0.08), cx = (o.w * s) / 2, cy = (y + 0.5) * s, q = c.createLinearGradient(cx - hw, 0, cx + hw, 0); q.addColorStop(0, "rgba(242,179,61,0)"); q.addColorStop(0.5, "rgba(255,236,190,.95)"); q.addColorStop(1, "rgba(242,179,61,0)"); c.globalAlpha = 1 - g; c.fillStyle = q; c.beginPath(); c.ellipse(cx, cy, hw, h / 2, 0, 0, 7); c.fill(); }); c.globalCompositeOperation = "source-over"; }
                bits.forEach((b) => { b.age += dt; if (b.age > b.life) return; b.vy += 34 * s * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; const z = b.z * (1 - (b.age / b.life) * 0.5); c.save(); c.globalAlpha = Math.min(1, (1 - b.age / b.life) * 1.8); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = b.col; c.fillRect(-z / 2, -z / 2, z, z); c.restore(); });
            }
            const u = Math.max(0, Math.min(1, (t - POP) / 950)), line = big > 1 ? big + " rows  +" + o.pts : "+" + o.pts;
            if (u > 0 && u < 1) { const k = u < 0.18 ? 0.6 + (u / 0.18) * 0.5 : u < 0.3 ? 1.1 - ((u - 0.18) / 0.12) * 0.1 : 1; c.save(); c.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; c.translate((o.w * s) / 2, Math.max(1.4, Math.min(midY, o.h - 1) - (o.reduce ? 0 : u * 1.6)) * s); c.scale(k, k); c.font = "800 " + Math.round(s * (big > 1 ? 1.35 : 1.5)) + "px 'Bricolage Grotesque','Instrument Sans',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = s * 0.3; c.lineJoin = "round"; c.strokeStyle = "#081B45"; c.strokeText(line, 0, 0); c.fillStyle = "#FFD27A"; c.fillText(line, 0, 0); c.restore(); }
            c.globalAlpha = 1;
        }
        if (!shown && t >= showAt) { shown = true; if (o.onGrid) o.onGrid(); }
        if (t < END) raf = requestAnimationFrame(frame); else stop();
    }
    function stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); el.remove(); if (!shown) { shown = true; if (o.onGrid) o.onGrid(); } if (o.onEnd) o.onEnd(); }
    raf = requestAnimationFrame(frame);
    return { el, live: () => !dead, stop };
}
