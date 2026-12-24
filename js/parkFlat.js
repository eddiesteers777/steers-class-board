/* ==========================================
   Anchor Board — the park games' places drawn flat, straight from above, for a device with no 3D (Dec 24 2026). The same calls as js/parkScene.js, so
   js/parkPlay.js can't tell them apart: size, project, pick, person, ball, marks, draw, slow, end. The game is the same game with either one.
========================================== */
import * as Buddy from "./buddy.js?v=2";
const U = { hoop: 60, field: 85, key: 60, pace: 50 }, LIFT = 0.42, TAU = Math.PI * 2, BOX = { hoop: [-6.9, -4.7, 6.9, 10.9], field: [-9.3, -5.7, 9.3, 5.9], key: [-6.4, -1.7, 6.4, 11.2], pace: [-1.9, -3.6, 26.6, 3.9] };

export function openPark(canvas, g) {
    const TALL = { hoop: 1.95, field: 1.6, key: 1.8, pace: 2.3 }[g], BIG = { hoop: 1.7, field: 1.35, key: 1.55, pace: 2 }[g], court = g === "hoop" || g === "key";   // how high over someone's feet their name goes, and how tall they are drawn
    const c = canvas.getContext("2d"), B = BOX[g], kids = new Set(), pics = new Map(); let W = 2, H = 2, dpr = 1, s = 40, ox = 0, oy = 0, list = [], bl = null, roll = 0, dead = false, again = 0, stay = null;
    const X = (x) => ox + x * s, Y = (y) => oy - y * s, up = (h) => (h / U[g]) * s * LIFT, project = ([x, y], h = 0) => [X(x), Y(y) - up(h)], head = (p) => [X(p[0]), Y(p[1]) - s * TALL], pick = (px, py) => [(px - ox) / s, (oy - py) / s];
    const size = (w, h, ratio, free) => { W = Math.max(2, w); H = Math.max(2, h); dpr = ratio || 1; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); const f = free || { x0: 0, y0: 0, x1: W, y1: H }; s = Math.max(6, Math.min((f.x1 - f.x0) / (B[2] - B[0]), (f.y1 - f.y0) / (B[3] - B[1]))); ox = (f.x0 + f.x1) / 2 - ((B[0] + B[2]) / 2) * s; oy = (f.y0 + f.y1) / 2 + ((B[1] + B[3]) / 2) * s; stay = null; };
    const line = (o, x0, y0, x1, y1, w, col) => { o.strokeStyle = col; o.lineWidth = Math.max(1, w * s); o.beginPath(); o.moveTo(X(x0), Y(y0)); o.lineTo(X(x1), Y(y1)); o.stroke(); }, box = (o, x0, y0, x1, y1, col) => { o.fillStyle = col; o.fillRect(X(x0), Y(y1), (x1 - x0) * s, (y1 - y0) * s); }, arc = (o, x, y, r, a, b, w, col) => { o.strokeStyle = col; o.lineWidth = Math.max(1, w * s); o.beginPath(); o.arc(X(x), Y(y), r * s, -b, -a); o.stroke(); };
    /** What never moves, drawn once for this size. */
    function ground() {
        if (stay) return stay; stay = document.createElement("canvas"); stay.width = canvas.width; stay.height = canvas.height; const o = stay.getContext("2d"); o.scale(dpr, dpr); o.fillStyle = "#4C7F38"; o.fillRect(0, 0, W, H); const L = "#F6F4EC", G1 = "rgba(255,255,255,.34)", A = "#FFDF93";
        if (g === "key") {
            box(o, -6.7, -20, 6.7, 10.7, "#16336E"); box(o, -6, -20, 6, 10, "#3E78B2"); box(o, -5.9, -1.6, 5.9, 9.9, "#C9D3DE"); line(o, -5.9, -1.6, 5.9, -1.6, 0.12, "#2F7FD6"); line(o, -6, 10, 6, 10, 0.08, L); for (const e of [-1, 1]) line(o, e * 6, -20, e * 6, 10, 0.08, L);
        } else if (g === "pace") {
            box(o, -20, -2.44, 60, 2.44, "#A9452F"); for (let i = 0; i <= 4; i++) line(o, -20, -2.44 + i * 1.22, 60, -2.44 + i * 1.22, 0.07, L); line(o, 0, -2.44, 0, 2.44, 0.14, L); line(o, 25, -2.44, 25, 2.44, 0.18, L); o.fillStyle = "#F2B33D"; o.font = "800 " + Math.max(9, s * 0.62) + "px sans-serif"; o.textAlign = "center"; o.textBaseline = "middle"; for (let x = 5; x < 25; x += 5) { line(o, x, -2.44, x, -1.9, 0.08, "#F2B33D"); line(o, x, 1.9, x, 2.44, 0.08, "#F2B33D"); o.fillText(String(x), X(x), Y(-1.5)); }
        } else if (g === "hoop") {
            box(o, -6.7, -20, 6.7, 10.7, "#16336E"); box(o, -6, -20, 6, 10, "#3E78B2"); box(o, -2, 4, 2, 10, "#D9952B"); o.fillStyle = "#D9952B"; o.beginPath(); o.arc(X(0), Y(4), 2 * s, 0, Math.PI); o.fill(); for (let x = -6; x <= 6; x++) line(o, x, -10, x, 10, 0.03, G1); for (let y = -10; y <= 10; y++) line(o, -6, y, 6, y, 0.03, G1);
            line(o, -6, 10, 6, 10, 0.08, L); for (const e of [-1, 1]) { line(o, e * 6, -20, e * 6, 10, 0.08, L); line(o, e * 2, 4, e * 2, 10, 0.07, L); } line(o, -2, 4, 2, 4, 0.07, L); arc(o, 0, 4, 2, Math.PI, TAU, 0.07, L); arc(o, 0, 0, 1.8, 0, TAU, 0.07, L);
            line(o, -6, 0, 6, 0, 0.09, A); line(o, 0, -10, 0, 10, 0.09, A);
        } else {
            for (let i = 0; i < 16; i++) box(o, -8 + i, -5, -7 + i, 5, i % 2 ? "#6FA648" : "#5C9640"); for (let x = -8; x <= 8; x++) line(o, x, -5, x, 5, 0.03, G1); for (let y = -5; y <= 5; y++) line(o, -8, y, 8, y, 0.03, G1);
            const q = (a, b, x, y) => { line(o, a, b, x, b, 0.07, L); line(o, x, b, x, y, 0.07, L); line(o, x, y, a, y, 0.07, L); line(o, a, y, a, b, 0.07, L); }; q(-8, -5, 8, 5); for (const e of [-1, 1]) { q(e * 8, -3, e * 6, 3); q(e * 8, -2.2, e * 7.2, 2.2); q(e * 8, -1.76, e * 9, 1.76); } arc(o, 0, 0, 1.5, 0, TAU, 0.07, L); line(o, -8, 0, 8, 0, 0.1, "#F2B33D"); line(o, 0, -5, 0, 5, 0.1, "#F2B33D");
        } return stay;
    }
    function pic(look, move) {
        const k = look + move; let p = pics.get(k); if (p) return p; p = new Image(); pics.set(k, p); const t = Buddy.svg(look, { size: 220, pose: move, yaw: g === "pace" ? 62 : court ? -20 : -30 }).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '); p.onload = () => { if (dead) return; cancelAnimationFrame(again); again = requestAnimationFrame(draw); }; p.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(t); return p;
    }
    function person(look) { const me = { spot: [0, 0], move: "", on: true, at(p) { me.spot = p; return me; }, pose(n, t = 0) { me.move = n === "cheer" || n === "oops" ? n : ""; me.hop = n === "jog" ? Math.abs(Math.sin(t * Math.PI)) * 6 : 0; return me; }, show(on) { me.on = !!on; return me; }, end() { kids.delete(me); }, look }; kids.add(me); return me; }
    function mark(m) {
        const col = m.c || "#F2B33D", w = Math.max(2.5, s * 0.1), at = (p) => [X(p[0]), Y(p[1])]; c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.setLineDash([]); const [x0, y0] = m.a ? at(m.a) : [0, 0], [x1, y1] = m.b ? at(m.b) : [0, 0], L = Math.hypot(x1 - x0, y1 - y0) || 1, u = [(x1 - x0) / L, (y1 - y0) / L];
        if (m.k === "line" || m.k === "dash") { if (m.k === "dash") c.setLineDash([s * 0.26, s * 0.22]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); } else if (m.k === "ring") { c.beginPath(); c.arc(x0, y0, (m.r || 30) / U[g] * s, 0, TAU); c.stroke(); if (m.dot) { c.beginPath(); c.arc(x0, y0, s * 0.1, 0, TAU); c.fill(); } }
        else if (m.k === "quads") { c.beginPath(); for (const q of m.l) { q.forEach((p, i) => (i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); c.closePath(); } c.fill(); c.lineWidth = 0.8; c.stroke(); }
        else if (m.k === "path") { c.lineWidth = Math.max(2, ((m.w || 7) / U[g]) * s); c.lineJoin = "round"; c.beginPath(); m.p.forEach((p, i) => (i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); c.stroke(); }
        else if (m.k === "arrow") { if (L < s * 0.5) return; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - u[0] * s * 0.3, y1 - u[1] * s * 0.3); c.stroke(); c.beginPath(); c.moveTo(x1, y1); for (const e of [1, -1]) c.lineTo(x1 - u[0] * s * 0.32 - e * u[1] * s * 0.17, y1 - u[1] * s * 0.32 + e * u[0] * s * 0.17); c.fill(); }
        else if (m.k === "corner") { const [x2, y2] = at(m.d), l2 = Math.hypot(x2 - x0, y2 - y0) || 1, v = [(x2 - x0) / l2, (y2 - y0) / l2], q = s * 0.3; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + u[0] * q, y0 + u[1] * q); c.lineTo(x0 + (u[0] + v[0]) * q, y0 + (u[1] + v[1]) * q); c.lineTo(x0 + v[0] * q, y0 + v[1] * q); c.stroke(); }
    }
    function draw() {
        if (dead) return; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(ground(), 0, 0); c.scale(dpr, dpr); c.lineCap = "round"; list.forEach(mark);
        if (court) { const [x, y] = project([0, 8.75], 183), [rx, ry] = project([0, 8], 183); c.fillStyle = "rgba(5,12,30,.28)"; c.beginPath(); c.ellipse(X(0), Y(8), s * 0.34, s * 0.16, 0, 0, TAU); c.fill(); c.fillStyle = "#F7F5EF"; c.strokeStyle = "#0E2756"; c.lineWidth = 3; c.fillRect(x - s * 0.9, y - s * 0.5, s * 1.8, s * 0.8); c.strokeRect(x - s * 0.9, y - s * 0.5, s * 1.8, s * 0.8); c.strokeStyle = "#E0561F"; c.lineWidth = Math.max(3, s * 0.09); c.beginPath(); c.ellipse(rx, ry, s * 0.34, s * 0.16, 0, 0, TAU); c.stroke(); }
        [...kids].filter((k) => k.on).sort((a, b) => b.spot[1] - a.spot[1]).forEach((k) => { const x = X(k.spot[0]), y = Y(k.spot[1]), h = s * BIG, p = pic(k.look, k.move); c.fillStyle = "rgba(5,12,30,.3)"; c.beginPath(); c.ellipse(x, y, h * 0.2, h * 0.09, 0, 0, TAU); c.fill(); if (p.complete && p.naturalWidth) { const w = (h * p.naturalWidth) / p.naturalHeight; c.drawImage(p, x - w / 2, y - h * 0.95 - (k.hop || 0), w, h); } });
        if (bl) { const [x, y] = project(bl, bl[2]), r = s * (court ? 0.2 : g === "pace" ? 0.3 : 0.17), a = roll; if (g === "pace") { const q = c.createRadialGradient(x, y, 0, x, y, r * 3); q.addColorStop(0, "rgba(255,244,196,1)"); q.addColorStop(0.3, "rgba(255,214,110,.95)"); q.addColorStop(1, "rgba(255,200,80,0)"); c.fillStyle = q; c.beginPath(); c.arc(x, y, r * 3, 0, TAU); c.fill(); return; } c.fillStyle = "rgba(5,12,30,.32)"; c.beginPath(); c.ellipse(X(bl[0]), Y(bl[1]), r, r * 0.5, 0, 0, TAU); c.fill(); c.fillStyle = g === "hoop" ? "#D9702A" : "#F7F5EF"; c.strokeStyle = g === "hoop" ? "#2A1710" : "#16254A"; c.lineWidth = Math.max(1, r * 0.13); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); }
    }
    return { kind: "2d", size, project, head, pick, person, ball(p, t = 0) { bl = p; roll = t; }, marks(l) { list = l || []; }, draw, slow() {}, end() { dead = true; cancelAnimationFrame(again); kids.clear(); pics.clear(); }, info: () => ({}) };
}
