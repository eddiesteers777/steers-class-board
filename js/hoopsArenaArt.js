/* ==========================================
   Anchor Board — the pictures in Harbor Hoops' stadium (Dec 26 2026, js/hoopsArena.js), all painted here while it loads, so there is nothing to download.

   courtMap(size)   a quarter of the floor (the other three are its mirror): red the white lines, green the team's paint, blue how much light falls there and the patterns in the paint, alpha the navy border
   planks(size)     maple boards, their length along z.  decals(size): the anchor at center court and the words beside the lines, laid over the paint
   people(size)     the crowd as cards: 8 people across, 4 poses down (sitting, clapping, arms up, foam finger). Not in color: red is the shirt, green skin, blue hair and trousers, so one picture dresses everybody
   signs(sheet)     banners, suite windows, padding and the rest, on one js/hallKit.js sheet.  lampMap(lamps): the lamps from below, for the floor to mirror
========================================== */
import { COURT as C } from "./hoopsCourt.js?v=1";
const TAU = Math.PI * 2, FT = "Archivo, 'Arial Narrow', Arial, sans-serif", NAVY = "#081B45", BLUE = "#10358A", SKY = "#7FAEDD", GOLD = "#F2B33D", PAPER = "#F6F9FD";
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
export const maker = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
/** The ring anchor of js/parkPlace.js. */
export function anchorMark(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s / 512, s / 512); g.lineCap = "round"; const arc = (d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); };
    arc("M101.9 317.8 A170 170 0 0 1 101.9 174.2", "#3E7BD6", 30); arc("M410.1 174.2 A170 170 0 0 1 410.1 317.8", "#3E7BD6", 30); arc("M400.2 336.1 A170 170 0 0 1 111.8 336.1", GOLD, 30);
    arc("M353.0 190.0 A112 112 0 0 1 358.3 291.6", "#C9D8EA", 28); arc("M153.7 291.6 A112 112 0 0 1 159.0 190.0", "#C9D8EA", 28); arc("M352.0 303.7 A112 112 0 0 1 160.0 303.7", PAPER, 28); arc("M256 160 L256 344", PAPER, 28); arc("M204 200 L308 200", PAPER, 24);
    g.beginPath(); g.arc(256, 122, 30, 0, TAU); g.strokeStyle = GOLD; g.lineWidth = 22; g.stroke(); g.restore();
}
/** Words as wide as they can be in a box, with a slant. */
export function words(g, t, x, y, w, h, color, { slant = -0.12, weight = 900 } = {}) {
    g.save(); let z = h; g.font = `italic ${weight} ${z}px ${FT}`; const m = g.measureText(t).width || 1; g.translate(x, y); g.transform(Math.min(1.35, w / m), 0, slant * 0.4, 1, 0, 0); if (m > w * 1.02 && w / m < 0.8) { z = h; }
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(t, 0, h * 0.04); g.restore();
}

/* ---------- the floor ---------- */
export const BAND = { x: C.W + 88, z: C.L + 108 };   // the navy border round the court ends here
export async function courtMap(k = 1.6, rest = async () => {}) {
    const W = Math.round(C.apron.x * k), H = Math.round(C.apron.z * k), cv = () => { const r = canvas(W, H); r[1].scale(k, k); r[1].fillStyle = "#000"; r[1].fillRect(0, 0, 900, 1200); return r; }, w = 3.7, LZ = C.L, zc = C.rimZ - Math.sqrt(C.arc ** 2 - C.corner ** 2);
    const [, L] = cv(), [, P] = cv(), [, B] = cv(), [, A] = cv();
    /* lines */
    L.strokeStyle = L.fillStyle = "#fff"; L.lineWidth = w; const line = (...p) => { L.beginPath(); p.forEach(([x, z], i) => (i ? L.lineTo(x, z) : L.moveTo(x, z))); L.stroke(); }, arc = (x, z, r, a, b, G = L) => { G.beginPath(); G.arc(x, z, r, a, b); G.stroke(); };
    line([C.W + w / 2, -5], [C.W + w / 2, LZ + w / 2], [-5, LZ + w / 2]); line([-5, 0], [C.W, 0]); arc(0, 0, C.center, 0, TAU);
    line([C.key, LZ], [C.key, C.foul], [-5, C.foul]); arc(0, C.foul, C.center, Math.PI, TAU); L.setLineDash([17, 14]); arc(0, C.foul, C.center, 0, Math.PI); L.setLineDash([]);
    line([C.corner, LZ], [C.corner, zc]); L.beginPath(); L.arc(0, C.rimZ, C.arc, Math.atan2(zc - C.rimZ, C.corner), -Math.PI / 2, true); L.stroke();
    arc(0, C.rimZ, C.restricted, Math.PI, TAU); line([C.restricted, C.rimZ], [C.restricted, C.boardZ - 4]);
    for (const [d, t] of [[137, 18], [201, 3.7], [256, 3.7], [311, 3.7]]) L.fillRect(C.key, LZ - d, 11, t); line([C.W - 55, LZ - 512], [C.W, LZ - 512]); line([C.key + 55, LZ - 10], [C.key + 55, LZ]);
    /* paint in the team's color: the key, and a stripe along the outside of the border */
    P.fillStyle = "#fff"; P.fillRect(0, C.foul, C.key, LZ - C.foul); P.fillRect(BAND.x - 13, 0, 13, BAND.z); P.fillRect(0, BAND.z - 13, BAND.x, 13);
    P.fillStyle = "#8c8c8c"; P.beginPath(); P.arc(0, C.foul, C.center, Math.PI, TAU); P.fill();
    A.fillStyle = "#fff"; A.beginPath(); A.rect(0, 0, BAND.x, BAND.z); A.rect(0, 0, C.W + w, LZ + w); A.fill("evenodd");
    await rest();
    /* light and patterns: 168 is plain */
    const px = B.getImageData(0, 0, W, H), d = px.data, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let j = 0, i = 0; j < H; j++) { const z = (j + 0.5) / k, az = 1 - 0.80 * sm(LZ - 150, LZ + 190, z); for (let q = 0; q < W; q++, i += 4) { const x = (q + 0.5) / k, ax = 1 - 0.80 * sm(C.W - 110, C.W + 190, x); let v = Math.min(ax, az) * 0.4 + ax * az * 0.6;
        v *= 1 - 0.10 * sm(0, 1, Math.abs(((z + 143) % 286) / 143 - 1)) * sm(0, 1, Math.abs(((x + 120) % 240) / 120 - 1)) ; v *= 1 - 0.55 * Math.max(sm(60, 0, C.apron.x - x), sm(50, 0, C.apron.z - z)); d[i] = d[i + 1] = d[i + 2] = 168 * v; } }
    B.putImageData(px, 0, 0); await rest();
    B.save(); B.beginPath(); B.rect(0, 0, C.W, LZ); B.clip(); B.globalCompositeOperation = "multiply"; B.fillStyle = "#c9c2bd"; B.beginPath(); B.rect(0, 0, 640, LZ); B.moveTo(C.corner, LZ); B.lineTo(C.corner, zc); B.arc(0, C.rimZ, C.arc, Math.atan2(zc - C.rimZ, C.corner), -Math.PI / 2, true); B.lineTo(0, LZ); B.closePath(); B.fill("evenodd"); B.restore();   // the boards outside the arc are stained darker
    B.save(); B.beginPath(); B.rect(0, C.foul, C.key, LZ - C.foul); B.clip(); B.lineWidth = 7; for (let r = 40; r < 640; r += 30) { B.strokeStyle = `rgba(255,255,255,${0.05 + 0.16 * Math.min(1, r / 500)})`; arc(0, LZ + 60, r, Math.PI, TAU, B); }   // rings of a wave going out from under the hoop
    const gr = B.createLinearGradient(0, C.foul, 0, LZ); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.28)"); B.fillStyle = gr; B.fillRect(0, C.foul, C.key, LZ); B.restore();
    const soft = (x, z, rx, rz, a) => { B.save(); B.translate(x, z); B.scale(rx, rz); const g = B.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.62})`); g.addColorStop(1, "rgba(0,0,0,0)"); B.fillStyle = g; B.fillRect(-1, -1, 2, 2); B.restore(); };
    soft(0, 975, 84, 92, 0.85); soft(0, 850, 40, 120, 0.22); soft(0, C.rimZ, 30, 30, 0.16); soft(0, C.boardZ + 6, 74, 20, 0.2);   // what the goal keeps dark
    await rest();
    const out = new Uint8Array(W * H * 4), a = L.getImageData(0, 0, W, H).data, b = P.getImageData(0, 0, W, H).data, c = B.getImageData(0, 0, W, H).data, e = A.getImageData(0, 0, W, H).data; for (let i = 0; i < out.length; i += 4) { out[i] = a[i]; out[i + 1] = b[i]; out[i + 2] = c[i]; out[i + 3] = e[i]; }
    return { data: out, w: W, h: H };
}
export const TILE = [256, 1024];   // how big one picture of boards is on the floor
export function planks(S = 512) {
    const [c, g] = canvas(S, S * 2), r = maker(77), N = 76, w = S / N, k = (S * 2) / TILE[1];
    for (let i = 0; i < N; i++) { let z = -r() * 160 * k; while (z < S * 2) { const l = (70 + r() * 150) * k, t = r(), v = 0.9 + 0.14 * t + (r() < 0.08 ? -0.1 : 0); g.fillStyle = `rgb(${Math.round(226 * v)},${Math.round((168 + 8 * r()) * v)},${Math.round((110 + 14 * r()) * v)})`; g.fillRect(i * w, z, w + 1, l); g.fillStyle = "rgba(90,50,20,.30)"; g.fillRect(i * w, z, w, 1.2);
        for (let q = 0; q < 3; q++) { g.fillStyle = `rgba(120,72,30,${0.05 + 0.09 * r()})`; g.fillRect(i * w + r() * w, z + r() * l * 0.4, 0.6 + r(), l * (0.2 + 0.4 * r())); } z += l; } g.fillStyle = "rgba(80,44,16,.24)"; g.fillRect(i * w - 0.4, 0, 0.9, S * 2); }
    return c;
}
/** Where each decal is: [u0, v0, u1, v1] with v down the picture. */
export const DECAL = { logo: [0, 0, 0.625, 0.625], harbor: [0, 0.64, 0.5, 0.76], hoops: [0.5, 0.64, 1, 0.76], arena: [0, 0.78, 1, 0.9] };
export function decals(S = 1024) {
    const [c, g] = canvas(S, S); g.scale(S / 1024, S / 1024); g.beginPath(); g.arc(320, 320, 318, 0, TAU); g.fillStyle = NAVY; g.fill(); const h = g.createRadialGradient(320, 300, 30, 320, 320, 318); h.addColorStop(0, "rgba(36,84,190,.95)"); h.addColorStop(1, "rgba(8,27,69,0)"); g.fillStyle = h; g.fill();
    g.save(); g.clip(); g.lineWidth = 5; for (let i = 0; i < 32; i++) { g.strokeStyle = "rgba(127,174,221,.13)"; g.beginPath(); g.moveTo(320, 320); const a = (i * TAU) / 32; g.lineTo(320 + Math.cos(a) * 330, 320 + Math.sin(a) * 330); g.stroke(); } g.restore();
    anchorMark(g, 320 - 275, 320 - 262, 550); g.strokeStyle = GOLD; g.lineWidth = 7; g.beginPath(); g.arc(320, 320, 296, 0, TAU); g.stroke();
    words(g, "HARBOR", 256, 716, 470, 118, PAPER); words(g, "HOOPS", 768, 716, 440, 118, GOLD); words(g, "TIP TIDE ARENA", 512, 860, 940, 104, PAPER); return c;
}
export const RIG = { x: 700, z: 1150, y: 1060 };
export function lampMap(lamps, S = 128) {
    const [c, g] = canvas(S, S * 2); g.fillStyle = "#000"; g.fillRect(0, 0, S, S * 2); for (const [x, , z, s] of lamps) { const u = (x / RIG.x * 0.5 + 0.5) * S, v = (z / RIG.z * 0.5 + 0.5) * S * 2, r = 7 * s, q = g.createRadialGradient(u, v, 0, u, v, r); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.35, "rgba(255,255,255,.6)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(u - r, v - r, r * 2, r * 2); } return c;
}

/* ---------- the crowd ---------- */
export const CARD = [52, 104];   // how wide and tall a card is
export function people(S = 1024) {
    const [c, g] = canvas(S, S), k = S / 8 / CARD[0]; const R = [1, 0, 0], K = [0, 1, 0], H = [0, 0, 1];
    /** Shaded like something round, lit from above and in front. x, y from the card's bottom middle. */
    const fill = (ch, x0, x1, hi = 1, lo = 0.5) => { const q = g.createLinearGradient(x0, 0, x1, 0), f = (v) => `rgb(${ch.map((e) => Math.round(255 * e * v)).join(",")})`; q.addColorStop(0, f(lo)); q.addColorStop(0.4, f(hi)); q.addColorStop(0.62, f(hi * 0.96)); q.addColorStop(1, f(lo * 0.9)); return q; };
    const egg = (ch, x, y, rx, ry, hi, lo) => { g.fillStyle = fill(ch, x - rx, x + rx, hi, lo); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
    const limb = (ch, p, w, v = 0.9) => { g.lineCap = g.lineJoin = "round"; for (const [a, b] of [[w, v * 0.62], [w * 0.55, v]]) { g.strokeStyle = `rgb(${ch.map((e) => Math.round(255 * e * b)).join(",")})`; g.lineWidth = a; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } };
    for (let pose = 0; pose < 4; pose++) for (let i = 0; i < 8; i++) {
        g.save(); g.beginPath(); g.rect((i * S) / 8, (pose * S) / 4, S / 8, S / 4); g.clip(); g.translate(((i + 0.5) * S) / 8, ((pose + 1) * S) / 4 - 1); g.scale(k, -k); const w = [13, 11.5, 14, 12, 13.5, 11, 12.5, 14.5][i], up = pose >= 2 ? 3 : 0, tilt = [0, 0.8, -0.7, 0.4, -0.4, 1, -1, 0][i];
        limb(H, [[-6, 12], [-8, 14], [-8, 0]], 9, 0.55); limb(H, [[6, 12], [8, 14], [8, 0]], 9, 0.5);   // knees and shins
        g.fillStyle = fill(R, -w, w); g.beginPath(); g.moveTo(-w * 0.86, 12); g.quadraticCurveTo(-w * 1.02, 34, -w, 46 + up); g.quadraticCurveTo(-w * 0.86, 52 + up, -4, 54 + up); g.lineTo(4, 54 + up); g.quadraticCurveTo(w * 0.86, 52 + up, w, 46 + up); g.quadraticCurveTo(w * 1.02, 34, w * 0.86, 12); g.closePath(); g.fill();
        const low = g.createLinearGradient(0, 12, 0, 40); low.addColorStop(0, "rgba(0,0,0,.55)"); low.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = low; g.globalCompositeOperation = "source-atop"; g.fillRect(-26, 8, 52, 34); g.globalCompositeOperation = "source-over";
        if (i === 2 || i === 6) { g.fillStyle = "rgba(255,255,0,.35)"; g.fillRect(-w * 0.8, 30, w * 1.6, 5); }   // a stripe
        const hy = 61.5 + up, hx = tilt; if (i === 1 || i === 5) egg(H, hx, hy - 4, 10.4, 14, 0.8, 0.35); if (i === 3) egg(H, hx, hy + 11, 5, 5, 0.9, 0.5);   // long hair, a bun
        limb(K, [[hx * 0.5, 50 + up], [hx, 56 + up]], 7, 0.6); if (i === 7) { egg(R, hx, hy + 1.6, 8.8, 9.6, 1, 0.55); } else egg(H, hx, hy + (i === 4 ? 2.4 : 1.4), i === 4 ? 11.4 : 8.7, i === 4 ? 11 : 9.9, 0.95, 0.4);
        egg(K, hx, hy - 2.4, 7.4, i === 7 ? 7.2 : 8, 1, 0.6); if (i === 7) { g.fillStyle = "rgb(120,0,0)"; g.beginPath(); g.ellipse(hx, hy + 3.2, 8.8, 2, 0, 0, TAU); g.fill(); }   // a cap
        if (i === 0 || i === 6) { g.strokeStyle = "rgb(0,0,150)"; g.lineWidth = 2.6; g.beginPath(); g.arc(hx, hy - 3, 6.4, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }   // a beard
        g.fillStyle = "rgb(0,0,50)"; for (const e of [-2.8, 2.8]) { g.beginPath(); g.ellipse(hx + e, hy - 1.4, 0.95, 1.4, 0, 0, TAU); g.fill(); } g.strokeStyle = "rgb(50,50,0)"; g.lineWidth = 1; g.beginPath(); if (pose === 0) g.arc(hx, hy - 3.6, 2.6, Math.PI * 1.2, Math.PI * 1.8); else { g.fillStyle = "rgb(70,20,0)"; g.ellipse(hx, hy - 5.6, 2.2, pose === 1 ? 1 : 1.9, 0, 0, TAU); g.fill(); } g.stroke();
        if (pose === 0) { limb(R, [[-w * 0.95, 45], [-w * 1.12, 31], [-w * 0.9, 24]], 7); limb(K, [[-w * 0.9, 24], [-3, 20]], 5); limb(R, [[w * 0.95, 45], [w * 1.12, 31], [w * 0.9, 24]], 7, 0.8); limb(K, [[w * 0.9, 24], [3, 20]], 5); }
        if (pose === 1) { limb(R, [[-w * 0.95, 45], [-w * 1.2, 33], [-w * 0.8, 34]], 7); limb(K, [[-w * 0.8, 34], [-1.5, 43]], 5.4, 1); limb(R, [[w * 0.95, 45], [w * 1.2, 33], [w * 0.8, 34]], 7, 0.8); limb(K, [[w * 0.8, 34], [1.5, 43]], 5.4, 1); }
        if (pose >= 2) { limb(R, [[-w * 0.9, 49], [-w * 1.28, 60], [-w * 1.26, 66]], 7); limb(K, [[-w * 1.26, 66], [-w * 1.05, 84]], 5.4, 1); egg(K, -w * 1.03, 88, 3.2, 4, 1, 0.7); }
        if (pose === 2) { limb(R, [[w * 0.9, 49], [w * 1.28, 60], [w * 1.26, 66]], 7, 0.8); limb(K, [[w * 1.26, 66], [w * 1.08, 85]], 5.4, 1); egg(K, w * 1.06, 89, 3.2, 4, 1, 0.7); }
        if (pose === 3) { limb(R, [[w * 0.9, 49], [w * 1.2, 60], [w * 1.0, 72]], 7, 0.8); g.fillStyle = "rgb(255,0,0)"; g.beginPath(); g.roundRect(w - 6, 72, 13, 16, 4); g.fill(); g.beginPath(); g.roundRect(w - 3, 84, 6, 18, 3); g.fill(); g.fillStyle = "rgba(90,0,0,.6)"; g.fillRect(w + 3.4, 74, 1.2, 12); }
        g.restore();
    }
    return c;
}

/* ---------- the sheet ---------- */
const HONORS = [["HARBOR CUP", "CHAMPIONS", NAVY, GOLD], ["HIGH TIDE", "INVITATIONAL", BLUE, PAPER], ["LANTERN BAY", "CONFERENCE", "#B5452F", PAPER], ["COMPASS ROSE", "CLASSIC", "#0F6B6B", PAPER], ["NORTH JETTY", "CHAMPIONS", GOLD, NAVY], ["STORM GLASS", "TROPHY", "#4A2F86", PAPER]];
export function signs(sheet) {
    const o = {}, put = (n, w, h, fn) => (o[n] = sheet.put(w, h, fn)); put("white", 16, 16, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(-4, -4, w + 8, h + 8); }); o.white = { u0: (o.white.u0 + o.white.u1) / 2, u1: (o.white.u0 + o.white.u1) / 2, v0: (o.white.v0 + o.white.v1) / 2, v1: (o.white.v0 + o.white.v1) / 2 };
    HONORS.forEach(([a, b, bg, fg], i) => put("honor" + i, 150, 224, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, w, 0); for (let k = 0; k <= 6; k++) q.addColorStop(k / 6, k % 2 ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.2)"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18);
        const [x, y, z] = a.split(" "); words(g, x, w / 2, 48, w - 40, 38, fg, { slant: 0 }); words(g, y + (z ? " " + z : ""), w / 2, 88, w - 40, 38, fg, { slant: 0 }); g.save(); g.translate(w / 2, 142); g.fillStyle = fg; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 11 : 26, t = (k * TAU) / 10; g[k ? "lineTo" : "moveTo"](Math.sin(t) * r, -Math.cos(t) * r); } g.fill(); g.restore(); words(g, b, w / 2, 192, w - 34, 24, fg, { slant: 0, weight: 700 }); }));
    for (let v = 0; v < 3; v++) put("suite" + v, 220, 100, (g, w, h) => { const r = maker(31 + v * 7), q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, ["#FFDFA6", "#CFE0FF", "#F7C987"][v]); q.addColorStop(0.3, ["#C07F3C", "#4F6FA8", "#A8642E"][v]); q.addColorStop(1, "#23130F"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "#FFF7E2"; for (let i = 0; i < 3; i++) g.fillRect(24 + i * 66, 7, 40, 4); g.fillStyle = "rgba(50,22,10,.6)"; g.fillRect(0, 34, w, 3); if (v !== 1) { g.fillStyle = "#8FC4FF"; g.fillRect(70 + v * 20, 24, 46, 26); g.fillStyle = "#2D5FA8"; g.fillRect(74 + v * 20, 28, 38, 18); }
        for (let i = 0; i < 6; i++) { const x = 16 + i * 34 + r() * 14, y = 58 + r() * 10; g.fillStyle = `rgba(${20 + r() * 40},${14 + r() * 16},${18 + r() * 30},.95)`; g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.fill(); g.beginPath(); g.roundRect(x - 11, y + 7, 22, 50, 8); g.fill(); } g.fillStyle = "#0A1124"; g.fillRect(0, h - 14, w, 14); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); });
    put("ball", 128, 64, (g, w, h) => { g.fillStyle = "#D8702B"; g.fillRect(0, 0, w, h); const r = maker(9); g.fillStyle = "rgba(90,34,8,.22)"; for (let i = 0; i < 500; i++) g.fillRect(r() * w, r() * h, 1.2, 1.2); g.strokeStyle = "#2A130A"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); for (const x of [0, w / 2, w]) { g.moveTo(x, 0); g.lineTo(x, h); } g.stroke(); for (const x of [w / 4, (3 * w) / 4]) { g.beginPath(); g.ellipse(x, h / 2, w * 0.13, h * 0.62, 0, 0, TAU); g.stroke(); } });
    put("pad", 200, 128, (g, w, h) => { g.fillStyle = "#0E2A66"; g.fillRect(0, 0, w, h); anchorMark(g, w / 2 - 54, 8, 108); });
    put("gate", 400, 80, (g, w, h) => { g.fillStyle = "#050E26"; g.fillRect(0, 0, w, h); anchorMark(g, 6, 4, 72); words(g, "TIP TIDE ARENA", 230, 41, 290, 46, PAPER); });
    put("under", 256, 256, (g, w) => { g.fillStyle = "#071128"; g.fillRect(0, 0, w, w); g.strokeStyle = SKY; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, w - 24); anchorMark(g, 38, 38, 180); });
    put("mural", 400, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, "#0A2050"); q.addColorStop(1, "#16449F"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(127,174,221,.35)"; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); for (let x = -10; x <= w + 10; x += 10) g.lineTo(x, 84 + i * 13 + Math.sin(x / 32 + i) * 7); g.stroke(); } words(g, "PLAY YOUR TIDE", w / 2, 50, w - 40, 54, PAPER); });
    put("clock", 96, 64, (g, w, h) => { g.fillStyle = "#05070D"; g.fillRect(0, 0, w, h); g.fillStyle = "#FF3B30"; g.font = "700 50px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("24", w / 2, h / 2 + 3); });
    return o;
}
/** The LED ribbon's picture: the words and the anchor over and over. Returns how many times they fit. */
export function ribbon(c, text, color) {
    const g = c.getContext("2d"), W = c.width, H = c.height; g.fillStyle = "#030A1C"; g.fillRect(0, 0, W, H); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, color); q.addColorStop(1, color); g.globalAlpha = 0.2; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.font = `italic 900 ${H * 0.74}px ${FT}`; g.textBaseline = "middle"; const one = g.measureText(text).width + H * 2.4, n = Math.max(1, Math.round(W / one)), s = W / n;
    for (let i = 0; i < n; i++) { g.save(); g.translate(i * s + s / 2, 0); const m = Math.min(1, (s - H * 1.7) / (g.measureText(text).width || 1)); g.textAlign = "center"; g.fillStyle = "#fff"; g.save(); g.translate(H * 0.55, H * 0.54); g.scale(m, 1); g.fillText(text, 0, 0); g.restore(); g.translate(-s / 2, 0); g.fillStyle = color; for (let k = 0; k < 3; k++) { g.beginPath(); const x = H * (0.2 + k * 0.36); g.moveTo(x, H * 0.14); g.lineTo(x + H * 0.2, H * 0.14); g.lineTo(x + H * 0.46, H * 0.5); g.lineTo(x + H * 0.2, H * 0.86); g.lineTo(x, H * 0.86); g.lineTo(x + H * 0.26, H * 0.5); g.fill(); } g.restore(); }
    g.fillStyle = color; g.fillRect(0, 0, W, H * 0.05); g.fillRect(0, H * 0.95, W, H * 0.05); return n;
}
