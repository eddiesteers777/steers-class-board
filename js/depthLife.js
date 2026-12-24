/* ==========================================
   Anchor Board — Depth Finder, the animals of the dive, each drawn by hand in canvas code. Dec 22 2026.
   LIFE is what a student can meet and log, at a depth where it has really been found, with one true fact and where that came
   from (src). AMBIENT is scenery: schools, jellies, krill. draw() paints any of them, and the landmarks from
   depthPlaces.js, so the sea only needs this file.

   How the art works: shapes are written once as points in a space 1,000 wide, turned into curves once, and bent while they
   are traced (swim, flap, pulse), so a body, its stripes and its shading always move together. Colors and gradients are
   made once per animal per step of darkness; glows are small pictures made once. Nothing is made fresh each frame.
========================================== */
import * as places from "./depthPlaces.js?v=1";
const PLACES = places.PLACES || [], drawPlace = places.drawPlace || (() => {});

/* ---------- the drawing kit ---------- */
const sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
let A0 = 1, Q = 1, D = 0;                                            // the caller's alpha, quality, darkness: set by draw()
let W = null, wx = 0, wy = 0;                                        // the bend in force; it leaves its answer in wx, wy
let bx = 0, bl = 1, ba = 0, bk = 0, bp = 0;
const spine = (x) => { const d = (bx - x) / bl; return d > 0 ? ba * d * Math.sqrt(d) * sin(bp - bk * d) : 0; };
const swimmer = (x, y) => { wx = x; wy = y + spine(x); };
// bend everything left of x0, more toward the tail: amp units at the tail, k waves, phase ph
function swim(x0, amp, k, ph, len = x0 + 500) { bx = x0; bl = len; ba = amp; bk = k; bp = ph; W = swimmer; }
const lean = (x) => Math.atan2(spine(x + 15) - spine(x - 15), 30);

// "x,y x,y! ..." -> a smooth curve through the points; ! is a sharp corner; "open" leaves the ends apart
function sh(s, open) {
    const pt = s.trim().split(/\s+/).map((q) => { const m = q.split(","); return [+m[0], parseFloat(m[1]), q.endsWith("!")]; }), n = pt.length, a = [];
    const tan = (i, dir) => {
        const p = pt[i], b = pt[(i + n - 1) % n], f = pt[(i + 1) % n], end = open && (i === 0 || i === n - 1);
        const u = p[2] || end ? (dir > 0 ? p : b) : b, v = p[2] || end ? (dir > 0 ? f : p) : f, l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
        return [(v[0] - u[0]) / l, (v[1] - u[1]) / l];
    };
    a.push(pt[0][0], pt[0][1]);
    for (let i = 0; i < (open ? n - 1 : n); i++) {
        const p = pt[i], q = pt[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 3, g = tan(i, 1), h = tan((i + 1) % n, -1);
        a.push(p[0] + g[0] * l, p[1] + g[1] * l, q[0] - h[0] * l, q[1] - h[1] * l, q[0], q[1]);
    }
    return { a: new Float32Array(a), z: !open, p: null };
}
function lay(c, s) {
    const a = s.a, n = a.length;
    W(a[0], a[1]); c.moveTo(wx, wy);
    for (let i = 2; i < n; i += 6) {
        W(a[i], a[i + 1]); const x1 = wx, y1 = wy; W(a[i + 2], a[i + 3]); const x2 = wx, y2 = wy; W(a[i + 4], a[i + 5]);
        c.bezierCurveTo(x1, y1, x2, y2, wx, wy);
    }
    if (s.z) c.closePath();
}
const still = (x, y) => { wx = x; wy = y; };
function fixed(s) { const p = new Path2D(), w = W; W = still; lay(p, s); W = w; return p; }
const trace = (c, s) => { c.beginPath(); lay(c, s); };
function F(c, s, col) { c.fillStyle = col; if (W) { trace(c, s); c.fill(); } else c.fill(s.p || (s.p = fixed(s))); }
function L(c, s, col, lw) { c.strokeStyle = col; c.lineWidth = lw; if (W) { trace(c, s); c.stroke(); } else c.stroke(s.p || (s.p = fixed(s))); }
function inside(c, s) { c.save(); if (W) { trace(c, s); c.clip(); } else c.clip(s.p || (s.p = fixed(s))); }
// rim light: what the shape uncovers when it slips down a little, a crescent along its lit top edge. A fill, so it costs far
// less than clipping; the colors fade out going down, which hides the crescent under the belly
function crescent(c, s, dy) {
    if (W) { c.beginPath(); lay(c, s); c.translate(0, dy); lay(c, s); c.translate(0, -dy); c.fill("evenodd"); return; }
    if (s.dy !== dy) { const p = new Path2D(), w = W; W = still; lay(p, s); W = (x, y) => { wx = x; wy = y + dy; }; lay(p, s); W = w; s.q = p; s.dy = dy; }
    c.fill(s.q, "evenodd");
}
function R(c, s, col, lw) { if (Q) { c.fillStyle = col; crescent(c, s, lw * .72); } }
const alpha = (c, a) => { c.globalAlpha = A0 * a; };
const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const oval = (c, x, y, rx, ry, a, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
const put = (c, x, y, a, sx = 1, sy = 1) => { c.save(); c.translate(x, y); if (a) c.rotate(a); if (sx !== 1 || sy !== 1) c.scale(sx, sy); };

/* colors: a palette is built once per animal and step of darkness, then kept */
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const al = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const PAL = new Map();
function pal(c, id, make) {
    const n = Math.round(D * 6); let row = PAL.get(id);
    if (!row) PAL.set(id, row = []);
    if (row[n]) return row[n];
    const d = n / 6, m = (a, b, o = 1) => { const p = rgb(a), q = rgb(b), v = (i) => Math.round(p[i] + (q[i] - p[i]) * d); return `rgba(${v(0)},${v(1)},${v(2)},${o})`; };
    const lin = (x0, y0, x1, y1, ...st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (st.length - 1), Array.isArray(s) ? s[1] : s)); return g; };
    const rad = (x, y, r0, r1, ...st) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (st.length - 1), Array.isArray(s) ? s[1] : s)); return g; };
    const rim = (y0, y1, o = 1) => lin(0, y0, 0, y1, m("#F4FFF4", "#A9DCFF", .85 * o), m("#F4FFF4", "#7FC4FF", .3 * o), m("#F4FFF4", "#7FC4FF", 0));
    return row[n] = make({ m, lin, rad, rim, d });
}
/* glows: one soft round picture per color, added to the light already there */
const GLOW = new Map();
function lamp(hex) {
    let s = GLOW.get(hex);
    if (!s) {
        s = document.createElement("canvas"); s.width = s.height = 64;
        const g = s.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        r.addColorStop(0, al(hex, 1)); r.addColorStop(.16, al(hex, .62)); r.addColorStop(.42, al(hex, .2)); r.addColorStop(1, al(hex, 0));
        g.fillStyle = r; g.fillRect(0, 0, 64, 64); GLOW.set(hex, s);
    }
    return s;
}
function glow(c, hex, x, y, r, a) {
    if (a < .02) return;
    c.globalCompositeOperation = "lighter"; c.globalAlpha = A0 * Math.min(1, a); c.drawImage(lamp(hex), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = A0; c.globalCompositeOperation = "source-over";
}
// an eye: ring, pupil, glint
function eye(c, x, y, r, ring, pupil = "#071018") {
    if (ring) dot(c, x, y, r, ring);
    dot(c, x, y, ring ? r * .62 : r, pupil); dot(c, x + r * .22, y - r * .26, r * .22, "rgba(255,255,255,.9)");
}
// a tapering limb that bends as it goes: heading a, curl along its length, a wave that runs down it. Leaves its tip in tx, ty
const NA = 13, lx = new Float32Array(NA + 1), ly = new Float32Array(NA + 1), rx = new Float32Array(NA + 1), ry = new Float32Array(NA + 1);
let tx = 0, ty = 0;
const NT = 9;
function limb(c, x, y, a, len, w0, w1, curl, amp, k, ph, col, add) {
    const st = len / NA;
    for (let i = 0; i <= NA; i++) {
        const s = i / NA, h = a + curl * s + amp * s * sin(ph - k * s), w = w0 + (w1 - w0) * s, nx = -sin(h) * w / 2, ny = cos(h) * w / 2;
        lx[i] = x + nx; ly[i] = y + ny; rx[i] = x - nx; ry[i] = y - ny; tx = x; ty = y; x += cos(h) * st; y += sin(h) * st;
    }
    if (!add) c.beginPath();
    c.moveTo(lx[0], ly[0]);
    for (let i = 1; i < NA; i++) c.quadraticCurveTo(lx[i], ly[i], (lx[i] + lx[i + 1]) / 2, (ly[i] + ly[i + 1]) / 2);
    c.lineTo(lx[NA], ly[NA]); c.lineTo(rx[NA], ry[NA]);
    for (let i = NA - 1; i > 0; i--) c.quadraticCurveTo(rx[i], ry[i], (rx[i] + rx[i - 1]) / 2, (ry[i] + ry[i - 1]) / 2);
    c.lineTo(rx[0], ry[0]); c.closePath();
    if (!add) { c.fillStyle = col; c.fill(); }
}
// the same as a line, for threads
function thread(c, x, y, a, len, curl, amp, k, ph) {
    const st = len / NT; c.moveTo(x, y);
    for (let i = 0; i < NT; i++) { const s = i / NT, h = a + curl * s + amp * s * sin(ph - k * s), qx = x, qy = y; x += cos(h) * st; y += sin(h) * st; if (i) c.quadraticCurveTo(qx, qy, (qx + x) / 2, (qy + y) / 2); }
    c.lineTo(x, y); tx = x; ty = y;
}

/* ---------- a fin that flexes: written from its root at 0,0 along +x ---------- */
let fl = 1, fa = 0;
const flexer = (x, y) => { const s = x / fl; wx = x; wy = y + (s > 0 ? fa * s * s : 0); };
function flex(len, amp) { fl = len; fa = amp; W = flexer; }
const ART = {};

/* ---------- the sunlight and twilight zones ---------- */
const DOL = {
    body: sh("478,28 456,12 420,4 392,-8! 386,-50 344,-96 260,-122 120,-130 -40,-116 -200,-74 -340,-28 -436,-8! -436,14! -340,34 -200,72 -40,108 110,124 240,110 330,82 392,56 446,48 474,44"),
    cape: sh("404,-4! 400,-70 340,-140 120,-160 -60,-140 -240,-90 -460,-20! -360,-6 -240,-22 -130,-50 -20,-46 70,-64 190,-56 280,-32 344,-14"),
    belly: sh("490,40! 440,38 372,40 300,62 200,68 80,74 -60,70 -190,52 -330,28! -220,90 -60,124 90,140 240,126 340,96 450,60"),
    dorsal: sh("96,-120! 52,-166 6,-204 -38,-218! -36,-178 -56,-112! 20,-100"),
    fluke: sh("26,-9! -10,-18 -52,-54 -108,-84! -96,-44 -74,-6! -92,26 -116,54! -62,40 -14,16 26,9!"),
    fin: sh("-30,0 0,-32 60,-38 128,-14 178,38! 116,40 54,34 0,26"),
    mouth: sh("474,28 424,26 378,32 344,20 332,8", true)
};
ART.dolphin = (c, t) => {
    const p = pal(c, "dolphin", ({ m, lin, rim }) => ({
        body: lin(0, -115, 0, 110, m("#5C93B2", "#3E6480"), m("#A9D2DC", "#6D95AC")), cape: m("#2F6488", "#26475F", .92), belly: lin(0, 30, 0, 115, m("#F4FBF6", "#B9D3DE", .1), m("#F4FBF6", "#B9D3DE", .95)),
        fin: lin(0, -40, 0, 45, m("#336B90", "#2B4D66"), m("#26526F", "#1D384C")), pec: lin(-20, 0, 80, 0, m("#8DBCCD", "#5C869E"), m("#336B90", "#2B4D66")), dark: m("#28567A", "#1E3C52"), line: m("#1F4A68", "#152F42", .7), rim: rim(-115, 40)
    }));
    const w = t * 2.7; c.scale(.92, .92); c.rotate(-.06 + sin(w - 1.2) * .035); c.translate(20, sin(w + .4) * 9);
    swim(260, 70, 1.9, w);
    const fx = -440, fy = spine(fx) + 4, fr = lean(fx);
    put(c, 150, 74, 2.25 + sin(w * .5) * .12, .82, -.8); W = null; F(c, DOL.fin, p.dark); c.restore();
    put(c, fx, fy, fr + sin(w - 2.6) * .22, 1.12, .78 + .3 * sin(w - 1.4)); F(c, DOL.fluke, p.fin); R(c, DOL.fluke, p.rim, 6); c.restore();
    W = swimmer;
    F(c, DOL.dorsal, p.fin); R(c, DOL.dorsal, p.rim, 7);
    F(c, DOL.body, p.body); inside(c, DOL.body); F(c, DOL.cape, p.cape); F(c, DOL.belly, p.belly); c.restore();
    R(c, DOL.body, p.rim, 9); L(c, DOL.mouth, p.line, 4.5);
    W = null; dot(c, 322, -8, 10.5, p.dark); eye(c, 323, -9, 8);
    put(c, 196, 72, 2.42 + sin(w * .5 + .6) * .14); F(c, DOL.fin, p.pec); c.restore();
};

const TUR = {
    shell: sh("262,-26 200,-104 90,-158 -60,-170 -200,-126 -300,-52 -368,18! -300,44 -180,66 0,76 160,62 240,26"),
    under: sh("244,10 180,52 0,72 -200,58 -330,24 -240,86 -60,118 120,106 214,64"),
    head: sh("212,-34! 268,-62 330,-84 398,-80 446,-46 462,-8! 430,14 372,26 300,34 214,34!"),
    jaw: sh("462,-8 424,-4 388,2 356,14", true),
    flip: sh("0,-42! 70,-66 170,-74 270,-46 362,28 398,96! 330,72 240,40 150,34 70,38 0,40!"),
    back: sh("0,-26! 60,-40 128,-28 168,8! 120,34 60,34 0,24!"),
    tail: sh("-340,6! -372,8 -412,26! -372,34 -330,30!"),
    plates: [sh("236,-52! 168,-124! 104,-92! 118,-26! 196,-8!"), sh("158,-130! 40,-168! 2,-108! 94,-92!"), sh("26,-170! -100,-160! -112,-100! -10,-108!"), sh("-112,-158! -216,-114! -212,-68! -122,-98!"), sh("-228,-108! -318,-34! -270,-22! -218,-60!"),
        sh("94,-82! 4,-98! -18,-22! 58,-6! 108,-22!"), sh("-10,-98! -112,-90! -132,-18! -28,-22!"), sh("-122,-88! -210,-58! -226,-6! -142,-16!"), sh("-218,-50! -268,-14! -300,20! -236,4!"),
        sh("202,2! 120,-16! 66,4! 40,50! 160,44! 212,24!"), sh("56,2! -20,-12! -60,44! 30,54!"), sh("-30,-10! -132,-8! -160,34! -70,46!"), sh("-142,-6! -232,4! -262,28! -170,36!")],
    spots: [[330, -56, 15, 11], [366, -58, 13, 10], [398, -48, 12, 9], [300, -32, 14, 10], [336, -26, 12, 8], [268, -30, 12, 9], [290, -4, 12, 8], [262, 2, 11, 8]],
    fs: [[60, -34, 17, 12], [104, -40, 18, 12], [150, -40, 18, 12], [198, -28, 17, 11], [244, -8, 16, 10], [286, 18, 14, 9], [84, -8, 14, 9], [130, -8, 14, 9], [178, 2, 14, 8], [226, 22, 13, 8], [322, 48, 11, 7]]
};
// both sea turtles beat their front flippers together, like wings: a slow pull down, a quicker lift
const stroke = (w) => sin(w + .45 * sin(w));
ART.turtle = (c, t) => {
    const p = pal(c, "turtle", ({ m, lin, rad, rim }) => ({
        shell: lin(0, -170, 0, 80, m("#A8803C", "#6B5B3A"), m("#5F5427", "#38351F")), plate: lin(0, -170, 0, 60, m("#C79A47", "#857047"), m("#7B6A2C", "#4A4527")), seam: m("#F0D58A", "#A99A66", .55),
        under: m("#F3E3A8", "#A9A077"), skin: lin(0, -90, 0, 60, m("#7FA05C", "#4E6B4C"), m("#D9DFA0", "#8D9B72")), flip: lin(0, -80, 90, 90, m("#6F9455", "#44603F"), m("#3F6B48", "#263F30")), far: m("#40704F", "#2A4536"),
        spot: m("#3F6A3F", "#24402E", .8), line: m("#33502F", "#1C2F22", .8), rim: rim(-170, 10)
    }));
    const w = t * 1.7, b = stroke(w), n = stroke(w - .55); c.translate(0, b * 14 - 24); c.rotate(-.06 + n * .03); c.scale(.92, .92);
    put(c, 150, -28, -2.05 + b * .5, .8, .8); flex(400, -n * 60); F(c, TUR.flip, p.far); W = null; c.restore();
    put(c, -236, 30, 2.72 + n * .14, .8, .8); F(c, TUR.back, p.far); c.restore();
    F(c, TUR.tail, p.far); F(c, TUR.under, p.under);
    c.save(); c.translate(0, -b * 5); F(c, TUR.head, p.skin); for (const s of TUR.spots) oval(c, s[0], s[1], s[2], s[3], 0, p.spot); L(c, TUR.jaw, p.line, 4); R(c, TUR.head, p.rim, 7); eye(c, 410, -34, 11, p.line); c.restore();
    put(c, -236, 44, 2.5 - n * .16); F(c, TUR.back, p.flip); c.restore();
    put(c, 176, 14, 1.75 + b * .62); flex(400, -n * 90); F(c, TUR.flip, p.flip); for (const s of TUR.fs) { W(s[0], s[1]); oval(c, wx, wy, s[2], s[3], 0, p.spot); } W = null; c.restore();
    F(c, TUR.shell, p.shell); for (const s of TUR.plates) { F(c, s, p.plate); L(c, s, p.seam, 4); } R(c, TUR.shell, p.rim, 11);
};

const MOL = {
    body: sh("356,-6 330,-70 270,-150 170,-226 40,-262 -90,-250 -190,-212 -232,-170! -262,-90 -270,0 -262,90 -232,170! -190,212 -90,250 40,262 170,222 270,140 332,62 352,22"),
    clavus: sh("-226,-176! -272,-160 -314,-116 -306,-84 -334,-56 -322,-22 -342,6 -324,34 -334,66 -306,92 -312,122 -268,164 -226,176! -240,60 -240,-60"),
    fin: sh("-58,0! -40,-90 -4,-200 34,-272 72,-286! 78,-200 80,-90 92,0!"),
    pec: sh("0,-30! -40,-44 -84,-24 -92,6 -76,36 -34,42 0,26!"),
    lips: sh("362,-14! 330,-22 316,2 330,28 360,24! 350,4!"),
    blot: [[-60, -170, 34, 22, .3], [40, -190, 26, 16, 0], [-130, -90, 40, 26, .5], [-20, -96, 30, 20, 0], [90, -130, 24, 14, .4], [-190, -20, 26, 34, 0], [-100, 0, 34, 22, 0], [150, -150, 18, 11, .5], [-160, 90, 30, 22, -.4], [0, -30, 20, 13, 0], [-60, 70, 24, 15, 0], [-215, -120, 16, 20, 0]]
};
ART.sunfish = (c, t) => {
    const p = pal(c, "sunfish", ({ m, lin, rim }) => ({
        body: lin(60, -262, -20, 262, m("#7F9DAE", "#5B7383"), m("#B9CFD3", "#8198A5"), m("#F1F6EC", "#B4C3C6")), blot: m("#F3FAF4", "#B9CBD2", .3), fin: lin(0, -280, 0, 10, m("#4E7086", "#374C5B"), m("#86A6B4", "#5E7583")),
        cl: lin(-340, 0, -220, 0, m("#5B7C90", "#3F5564"), m("#8FACB9", "#657C8A")), line: m("#4B6A7D", "#334855", .6), lip: m("#D9E3DF", "#9DB0B6"), rim: rim(-262, 20)
    }));
    const w = t * 1.9, s = sin(w), s2 = sin(w - .8); c.translate(0, s * 12); c.rotate(s2 * .045); c.scale(.7, .7);
    put(c, -96, -218, s * .3, 1, 1); W = (x, y) => { const k = -y / 280; wx = x + s2 * 60 * k * k; wy = y; }; F(c, MOL.fin, p.fin); R(c, MOL.fin, p.rim, 7); c.restore();
    put(c, -96, 218, -s * .3, 1, -1); F(c, MOL.fin, p.fin); c.restore(); W = null;
    W = (x, y) => { wx = x; wy = y; if (x < -240) wx = x + 14 * sin(w + y * .008); }; F(c, MOL.clavus, p.cl); W = null;
    F(c, MOL.body, p.body); inside(c, MOL.body); for (const b of MOL.blot) oval(c, b[0], b[1], b[2], b[3], b[4], p.blot);
    c.strokeStyle = p.line; c.lineWidth = 5; c.beginPath(); c.arc(330, 4, 214, 2.45, 3.75); c.stroke(); c.restore();
    R(c, MOL.body, p.rim, 13); F(c, MOL.lips, p.lip); L(c, MOL.lips, p.line, 5);
    eye(c, 246, -52, 29, p.lip); oval(c, 118, 6, 9, 24, .1, p.line);
    put(c, 92, 26, .1 + sin(w * 1.6) * .22, .72 + .28 * sin(w * 1.6 + 1), 1); F(c, MOL.pec, p.fin); c.restore();
};

const BLU = {
    body: sh("498,-4 470,-24 400,-42 300,-54 190,-62 60,-68 -80,-62 -220,-44 -340,-22 -438,-9! -438,7! -340,16 -220,30 -80,50 60,66 190,76 300,74 400,54 474,24"),
    belly: sh("500,2! 440,14 360,20 280,30 200,38 80,46 -40,44 -170,34 -330,14! -180,60 80,90 220,94 340,86 440,60"),
    pleats: ["480,14 420,28 330,36 230,44 110,52 0,50", "470,22 410,38 320,48 220,56 110,60 20,56", "452,30 390,48 310,60 214,68 120,68 40,62"].map((s) => sh(s, true)),
    jaw: sh("497,0 440,-2 370,0 310,10 268,22", true),
    dorsal: sh("-196,-44! -224,-64 -252,-72! -248,-56 -266,-34!"),
    fluke: sh("22,-8! -20,-22 -62,-62 -100,-108! -92,-56 -76,-4! -88,34 -104,76! -56,42 -12,16 22,7!"),
    fin: sh("-24,0 0,-16 60,-22 126,-12 180,16! 118,22 56,20 0,16"),
    spots: [[120, -34, 26, 8], [40, -40, 20, 7], [-60, -30, 30, 8], [-20, -8, 24, 8], [-150, -20, 26, 7], [80, -10, 22, 7], [180, -28, 18, 6], [-110, 6, 24, 7], [-230, -14, 24, 6], [10, 14, 20, 6], [-190, 8, 18, 6], [140, 10, 16, 6], [-300, -4, 20, 5], [230, -10, 14, 5]]
};
ART.bluewhale = (c, t) => {
    const p = pal(c, "bluewhale", ({ m, lin, rim }) => ({
        body: lin(0, -68, 0, 76, m("#3F7CA3", "#3A6485"), m("#74ABC4", "#56819B"), m("#A8D0D8", "#7FA6B8")), belly: lin(0, 10, 0, 84, m("#CBE5E4", "#8FB2C0", .15), m("#D8EDEA", "#A2C2CD", .9)), spot: m("#BFE0E8", "#8DB6CB", .3),
        fin: lin(0, -60, 0, 60, m("#3A7499", "#33597A"), m("#2A5A7C", "#22405A")), pec: lin(-16, 0, 70, 0, m("#9CC7D2", "#769DAF"), m("#3A7499", "#33597A")), line: m("#2B5C7E", "#1F3E55", .55), rim: rim(-70, 20)
    }));
    const w = t * 1.15; c.scale(.93, .93); c.rotate(sin(w - 1) * .02); c.translate(20, sin(w) * 5);
    swim(180, 56, 1.7, w);
    const y = spine(-432), r = lean(-432);
    put(c, 196, 50, 2.5 + sin(w * .6) * .1, .9, .8); W = null; F(c, BLU.fin, p.line); c.restore();
    put(c, -432, y, r + sin(w - 2.3) * .16, 1, .75 + .22 * sin(w - 1)); F(c, BLU.fluke, p.fin); R(c, BLU.fluke, p.rim, 5); c.restore();
    W = swimmer; F(c, BLU.dorsal, p.fin); F(c, BLU.body, p.body);
    inside(c, BLU.body); for (const s of BLU.spots) oval(c, s[0], s[1] + spine(s[0]), s[2], s[3], 0, p.spot); F(c, BLU.belly, p.belly); for (const s of BLU.pleats) L(c, s, p.line, 3); c.restore();
    R(c, BLU.body, p.rim, 7); L(c, BLU.jaw, p.line, 4); W = null;
    eye(c, 276, 6, 6.5); oval(c, 292, -56, 16, 4, .1, p.line);
    put(c, 214, 50, 2.72 + sin(w * .6 + .5) * .12); F(c, BLU.fin, p.pec); c.restore();
};

const MAN = {
    body: sh("318,-64 262,-86 196,-118 134,-190 66,-296 -20,-392 -110,-452 -206,-484! -170,-404 -156,-300 -166,-190 -200,-96 -240,-34! -262,0 -240,34! -200,96 -166,190 -156,300 -170,404 -206,484! -110,452 -20,392 66,296 134,190 196,118 262,86 318,64 334,0"),
    back: sh("226,0! 190,-60 110,-120 60,-220 -20,-320 -130,-420 -134,-310 -146,-190 -180,-80 -214,0! -180,80 -146,190 -134,310 -130,420 -20,320 60,220 110,120 190,60"),
    patch: sh("222,-30! 176,-78 130,-138 90,-212 62,-262! 22,-214 24,-150 66,-88 140,-46"),
    lobe: sh("-40,-20 0,-30 60,-34 124,-22 158,8! 126,24 84,20 40,30 0,30 -40,22"),
    gill: ["66,-30 40,-56 26,-80", "34,-26 8,-50 -6,-74", "2,-22 -22,-44 -36,-66"].map((s) => sh(s, true))
};
ART.manta = (c, t) => {
    const p = pal(c, "manta", ({ m, lin, rad, rim }) => ({
        body: lin(300, 0, -240, 0, m("#2F5D7B", "#304B63"), m("#22475F", "#1F3549"), m("#2A5673", "#28435A")), back: rad(40, 0, 20, 440, m("#122B40", "#0F1D2C"), m("#193850", "#15273A"), m("#23495F", "#1B3144", .25)),
        patch: m("#EAF5F2", "#AFC8D4", .94), edge: m("#D3EBEE", "#8FB8D0", .55), line: m("#0B1E2E", "#08131E", .55), lobe: lin(-20, 0, 60, 0, m("#2F5D7B", "#304B63"), m("#1B3B53", "#1B2F42")), tail: m("#1B3A53", "#1C3043")
    }));
    const w = t * 1.35, s = sin(w), s2 = sin(w - .7);
    c.translate(0, -s * 12); c.rotate(-.1); c.scale(.96, .72);
    limb(c, -236, 0, PI, 280, 15, 2, -.1 * s2, .16, 3, w, p.tail);
    put(c, 306, -52, .1 + s2 * .08); F(c, MAN.lobe, p.lobe); L(c, MAN.lobe, p.edge, 4); c.restore(); put(c, 306, 52, -.1 + s2 * .08, 1, -1); F(c, MAN.lobe, p.lobe); L(c, MAN.lobe, p.edge, 4); c.restore();
    // wing tips rise and fall together, a little behind the shoulders, and pull in toward the body at the ends of the beat
    const up = (x, y) => { const k = (y < 0 ? -y : y) / 484, e = k * k; wx = x - 26 * e * s2; wy = y * (1 - .2 * e * (1 - s * .4)) - e * (s * (1 - k) + s2 * k) * (y < 0 ? 120 : 84); };
    W = up; F(c, MAN.body, p.body); F(c, MAN.back, p.back); F(c, MAN.patch, p.patch); for (const g of MAN.gill) L(c, g, p.line, 5);
    c.save(); c.scale(1, -1); W = (x, y) => { up(x, -y); wy = -wy; }; F(c, MAN.patch, p.patch); for (const g of MAN.gill) L(c, g, p.line, 5); c.restore(); W = up;
    R(c, MAN.body, p.edge, 9); W = null;
    eye(c, 292, -78, 10, p.edge); eye(c, 292, 78, 10, p.edge);
};

const NAU = {
    shell: sh("150,-168! 60,-286 -90,-344 -250,-316 -370,-206 -418,-50 -388,110 -290,232 -140,292 20,280 130,206! 84,110 70,0 96,-90"),
    bands: ["-10,-342! 20,-250 36,-170 54,-100! 4,-180 -50,-250 -76,-344!", "-120,-343! -76,-240 -30,-150 26,-78! -56,-140 -130,-220 -188,-332!", "-228,-323! -170,-226 -90,-130 6,-52! -96,-90 -210,-180 -284,-292!", "-318,-266! -240,-176 -130,-90 -8,-28! -130,-46 -270,-110 -356,-222!", "-382,-180! -270,-104 -150,-48 -16,-4! -150,8 -310,-36 -404,-118!", "-416,-62! -300,-14 -160,8 -14,18! -150,54 -300,56 -415,8!", "-404,64! -280,82 -140,60 -6,36! -120,104 -260,142 -372,140!"].map((s) => sh(s)),
    hood: sh("66,-116! 112,-166 176,-164 236,-116 268,-54 250,-20! 190,-30 130,0 74,30! 58,-40"),
    head: sh("84,-20! 170,-40 250,-22 274,40 256,110 190,164 100,176! 76,90"),
    funnel: sh("96,150! 170,156 226,186 246,220! 206,240 150,226 96,204!")
};
ART.nautilus = (c, t) => {
    const p = pal(c, "nautilus", ({ m, lin, rad, rim }) => ({
        shell: rad(-120, -120, 20, 420, m("#FFF9EA", "#E4DED4"), m("#F4E6CC", "#C6BBAB"), m("#C9AE8B", "#7D7168")), band: lin(-300, -300, 40, 80, m("#B4512A", "#99452A"), m("#8E3A1E", "#6E2F20")), hood: lin(80, -160, 240, 0, m("#C9734A", "#A65B40"), m("#8E4227", "#663123")),
        head: lin(80, 0, 270, 60, m("#EFD0AC", "#B79A84"), m("#D8A67F", "#997765")), far: m("#C08A66", "#7E5D50"), arm: m("#EFC9A2", "#BE9A83"), line: m("#6B2E18", "#40201A", .6), hub: m("#3B2016", "#1D1210", .85), fun: m("#E9D3BB", "#A8907F"), spot: m("#F0B98C", "#C28A6C", .5), rim: rim(-344, 0)
    }));
    const w = t * 1.5, j = Math.max(0, sin(w)); c.translate(-10 - j * 14, sin(w * .6) * 12); c.rotate(sin(w - .6) * .05); c.scale(.94, .94);
    for (let i = 0; i < 7; i++) limb(c, 214, -10 + i * 22, -.32 + i * .16, 190 + (i % 3) * 34, 15, 5, .3 * sin(i * 2.1), .5, 4, w * .9 + i * 1.7, p.far);
    F(c, NAU.funnel, p.fun); F(c, NAU.head, p.head);
    F(c, NAU.shell, p.shell); inside(c, NAU.shell); for (const b of NAU.bands) F(c, b, p.band); c.restore(); dot(c, 6, -10, 24, p.hub); R(c, NAU.shell, p.rim, 12); L(c, NAU.shell, p.line, 3);
    for (let i = 0; i < 9; i++) limb(c, 216 + (i % 2) * 14, -24 + i * 20, -.5 + i * .17, 200 + ((i * 5) % 4) * 28, 18, 6, .35 * sin(i * 1.3 + 1), .55, 4.4, w + i * 1.1, p.arm);
    F(c, NAU.hood, p.hood); oval(c, 130, -110, 22, 13, -.5, p.spot); oval(c, 178, -122, 17, 10, .2, p.spot); oval(c, 172, -72, 20, 11, .3, p.spot); oval(c, 220, -78, 13, 9, .8, p.spot); oval(c, 112, -54, 15, 10, -.6, p.spot); R(c, NAU.hood, p.rim, 7);
    oval(c, 160, 44, 38, 34, 0, p.fun); dot(c, 162, 45, 23, p.line); dot(c, 163, 45, 9, p.hub);
};

const PEN = {
    body: sh("496,10! 440,-14 404,-26 376,-54 320,-80 250,-86 170,-98 60,-122 -90,-124 -230,-96 -350,-48 -420,-18! -500,2! -420,24 -350,40 -230,78 -80,112 70,116 190,92 270,58 336,42 392,30 440,20"),
    white: sh("262,34! 200,6 90,4 -60,26 -220,28 -380,14! -350,44 -230,82 -80,118 70,122 200,94 262,62!"),
    gold: sh("306,-34! 330,-8 320,26 276,52 196,72 150,60! 216,36 262,8 276,-22!"),
    bill: sh("402,18! 440,10 482,10! 440,18 404,26!"),
    flip: sh("40,-26 0,-36 -80,-42 -190,-32 -280,4! -200,26 -100,32 0,30 40,20"),
    foot: sh("-346,34! -392,44 -446,66! -418,74 -396,86! -372,76 -330,60!")
};
ART.penguin = (c, t) => {
    const p = pal(c, "penguin", ({ m, lin, rim }) => ({
        body: lin(0, -124, 0, 60, m("#4A6E8A", "#46617A"), m("#1D3B55", "#1B2E42"), m("#132A3F", "#101E2D")), white: lin(0, 0, 0, 120, m("#FFFFFF", "#D3E2EA"), m("#D9EDEF", "#93AFBF")), gold: lin(306, -34, 160, 60, m("#FFB52E", "#EFA93A"), m("#FFD978", "#D9BE77"), m("#FFF6DA", "#D3E2EA", 0)),
        bill: m("#F08A4B", "#C9743F"), flip: lin(40, 0, -280, 0, m("#26496A", "#2B4660"), m("#132A3F", "#13222F")), far: m("#C5DCE3", "#7E99A8"), foot: m("#22323D", "#17222B"), bub: m("#F2FFFF", "#BFE3FF", .5), rim: rim(-124, 10)
    }));
    const w = t * 3.1, b = sin(w), n = sin(w - .7);
    for (let i = 0; i < 9; i++) { const k = (t * .5 + i * .211) % 1; alpha(c, (1 - k) * .8); dot(c, -300 - k * 240 + 12 * sin(i * 3), -20 - k * k * 170 + ((i * 37) % 60) - 20, 4 + ((i * 7) % 9) * (1 - k * .4), p.bub); } alpha(c, 1);
    c.translate(0, -b * 9); c.rotate(-.1 + n * .025); swim(60, 16, 1.4, w * .5);
    put(c, 110, -58, .5 + b * .55, .86, .9); flex(-280, -n * 30); F(c, PEN.flip, p.far); W = null; c.restore();
    W = swimmer; F(c, PEN.foot, p.foot); F(c, PEN.body, p.body); inside(c, PEN.body); F(c, PEN.white, p.white); F(c, PEN.gold, p.gold); c.restore(); R(c, PEN.body, p.rim, 9); F(c, PEN.bill, p.bill); W = null;
    eye(c, 356, -28, 9, p.flip, "#05090D");
    put(c, 116, -12, -.16 - b * .55, 1.1, 1.1); flex(-280, n * 46); F(c, PEN.flip, p.flip); R(c, PEN.flip, p.rim, 8); W = null; c.restore();
};

const BAR = {
    body: sh("476,58! 420,30 350,14 250,30 150,20 60,-60 0,-138 -90,-150 -200,-116 -310,-64 -384,-34! -384,34! -300,66 -180,112 -40,146 110,156 260,142 380,112 456,82"),
    dome: sh("436,34 420,-40 366,-118 270,-176 150,-190 40,-166 -20,-130! 40,-60 130,16 250,40 350,30"),
    tail: sh("0,-34! -50,-80 -118,-126! -100,-60 -92,0 -100,62 -118,128! -50,82 0,34!"),
    fin: sh("30,0 0,-24 -70,-52 -160,-58 -214,-26! -200,6 -214,34 -150,48 -70,40 0,24"),
    dorsal: sh("-150,-120! -196,-178 -258,-198! -262,-150 -290,-68!"), anal: sh("-150,110! -196,172 -252,186! -258,130 -290,60!"),
    tube: sh("-44,60! -48,0 -44,-40! 0,-52 44,-40! 48,0 44,60! 0,74"),
    scale: ["-60,-104 -40,-20 -56,70 -80,132", "-120,-112 -100,-20 -116,70 -140,116", "-180,-106 -160,-20 -176,60 -200,100", "-240,-86 -222,-16 -236,50 -256,78", "0,-90 26,-10 14,80 -14,146"].map((s) => sh(s, true)),
    mouth: sh("474,60 430,66 396,82", true)
};
ART.barreleye = (c, t) => {
    const p = pal(c, "barreleye", ({ m, lin, rad, rim }) => ({
        body: lin(0, -150, 0, 150, m("#5A5E63", "#4C5560"), m("#34383E", "#252C35"), m("#4C4F52", "#343C46")), fin: lin(30, 0, -210, 0, m("#4A4E55", "#39414C"), m("#8C96A0", "#6E7E90", .55)), dome: lin(0, -190, 0, 40, m("#D9FBFF", "#A9E4FF", .5), m("#BDEFF5", "#6FB4DD", .16), m("#CFF6F8", "#7CC4E6", .26)),
        glass: lin(0, -190, 0, 40, "rgba(240,255,255,.95)", "rgba(190,235,255,.35)"), tube: lin(-46, 0, 46, 0, m("#3E4A4E", "#2C393F"), m("#98A9A8", "#71858A"), m("#354045", "#243036")), lens: rad(-10, -14, 2, 52, "#EFFFC2", "#7BEA5C", "#1F9A46"), face: m("#6B6F70", "#4B545D"),
        line: m("#23272B", "#161C23", .55), pit: m("#15181B", "#0B0F14"), rim: rim(-150, 20)
    }));
    const w = t * 1.3, b = sin(w), look = .55 + .55 * sin(t * .45); c.translate(0, b * 10); c.rotate(sin(w - .8) * .025);
    swim(-60, 34, 1.6, w * 1.4);
    put(c, -376, spine(-376), lean(-376) + sin(w * 1.4 - 1.8) * .2, .84 + .16 * sin(w * 1.4 - 1)); W = null; F(c, BAR.tail, p.fin); c.restore();
    put(c, 40, 96, .2 - b * .2, .8, .8); F(c, BAR.fin, p.line); c.restore(); W = swimmer;
    F(c, BAR.dorsal, p.fin); F(c, BAR.anal, p.fin); F(c, BAR.body, p.body); for (const s of BAR.scale) L(c, s, p.line, 5); R(c, BAR.body, p.rim, 8); W = null;
    // the eyes turn inside the clear head: straight up, then forward
    glow(c, "#6BE55A", 210, -70, 190, .12 + .16 * D);
    for (let i = 0; i < 2; i++) { put(c, 262 - i * 92, -22 + i * 10, look, .84 + i * .16, .84 + i * .16); F(c, BAR.tube, p.tube); put(c, 0, -44, 0, 1, .82); dot(c, 0, 0, 45, p.lens); oval(c, -14, -18, 13, 8, -.4, "rgba(255,255,255,.75)"); c.restore(); c.restore(); }
    F(c, BAR.dome, p.dome); L(c, BAR.dome, p.glass, 6); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 11; c.beginPath(); c.moveTo(118, -164); c.quadraticCurveTo(250, -166, 338, -98); c.stroke();
    oval(c, 414, 40, 15, 12, .3, p.pit); L(c, BAR.mouth, p.line, 6); oval(c, 120, 62, 10, 36, .2, p.line);
    put(c, 60, 92, -.1 + sin(w + .5) * .26); F(c, BAR.fin, p.fin); c.restore();
};

const SQU = {
    mantle: sh("-500,0 -430,-28 -330,-52 -240,-60 -170,-54 -138,-46! -126,0 -138,46! -170,54 -240,60 -330,52 -430,28"),
    fin: sh("-500,0! -474,-44 -424,-74 -366,-72 -326,-40! -400,-14"),
    head: sh("-146,-38! -100,-52 -50,-50 -6,-42! 4,0 -6,42! -50,50 -100,52 -146,38! -136,0"),
    sheen: sh("-452,-14! -360,-32 -240,-38 -156,-32! -240,-22 -360,-16"),
    club: sh("-14,-6! 30,-20 78,-24 128,0! 78,18 30,16 -14,6!")
};
// eight arms and two long feeding tentacles, a slow wave running down each
ART.giantsquid = (c, t) => {
    const p = pal(c, "giantsquid", ({ m, lin, rim }) => ({
        mantle: lin(0, -60, 0, 60, m("#F0A076", "#DD7256"), m("#C04A34", "#9A2F2C"), m("#8E2C26", "#571A22")), fin: m("#DA7150", "#B04339"), far: m("#93362C", "#631F26"), arm: lin(-10, 0, 330, 0, m("#C9543C", "#A83833"), m("#E08A67", "#CC6650"), m("#F0B394", "#E08A70")), ten: m("#E9997A", "#CC6251"),
        cup: m("#FFE9DA", "#F6C6B2", .9), fleck: m("#6E1E1C", "#3A0F16", .35), sheen: m("#FFE4D2", "#FFC0A4", .5), ring: m("#F6E7C8", "#E2DCBC"), line: m("#6A211C", "#30101A", .6), rim: rim(-62, 14)
    }));
    const w = t * 1.25, j = sin(w); c.translate(j * 10, sin(w * .7) * 8); c.rotate(-.08 + sin(w * .5) * .03);
    for (let i = 0; i < 4; i++) limb(c, -16, -28 + i * 18, -.46 + i * .3, 360 + i * 14, 36, 4, .7 * sin(i * 2 + .6), .8, 4.4, w + i * 1.4, p.far);
    for (let i = 0; i < 2; i++) { limb(c, -10, -8 + i * 16, -.08 + i * .2, 420, 15, 10, (i ? -.3 : .2), .42, 5, w * .9 + i * 2.2, p.ten); put(c, tx, ty, Math.atan2(ly[NA] - ly[NA - 2], lx[NA] - lx[NA - 2])); F(c, SQU.club, p.ten); for (let k = 0; k < 6; k++) dot(c, 20 + k * 16, 2, 6 - k * .6, p.cup); c.restore(); }
    for (let i = 0; i < 2; i++) { const f = 1 + .22 * sin(w * 1.8 - i); put(c, 0, 0, 0, 1, i ? -f : f); F(c, SQU.fin, p.fin); L(c, SQU.fin, p.line, 2.5); c.restore(); }
    F(c, SQU.head, p.mantle); W = (x, y) => { wx = x; wy = y * (1 + .05 * j); }; F(c, SQU.mantle, p.mantle);
    inside(c, SQU.mantle); c.fillStyle = p.fleck; c.beginPath(); for (let i = 0; i < 46; i++) { const u = -480 + (i * 61) % 340, v = -44 + (i * 37) % 92, q = 2.5 + (i % 3) * 1.6; c.moveTo(u + q, v); c.arc(u, v, q, 0, 7); } c.fill(); F(c, SQU.sheen, p.sheen); c.restore(); R(c, SQU.mantle, p.rim, 7); L(c, SQU.mantle, p.line, 3); W = null;
    for (let i = 0; i < 4; i++) {
        limb(c, -14, -32 + i * 21, -.42 + i * .29, 392 - (i % 2) * 46, 42, 4, .75 * sin(i * 1.7 + .3), .8, 4.2, w + 2 + i * 1.25, p.arm);
        c.fillStyle = p.cup; c.beginPath(); for (let k = 1; k < NA - 1; k++) { const u = lx[k] * .76 + rx[k] * .24, v = ly[k] * .76 + ry[k] * .24, r = 6.6 - k * .42; c.moveTo(u + r, v); c.arc(u, v, r, 0, 7); } c.fill();
    }
    dot(c, -74, 2, 37, p.line); eye(c, -74, 0, 33, p.ring, "#0A0608");
};

const VAM = {
    mantle: sh("-330,-6 -308,-78 -240,-124 -150,-134 -50,-118 40,-86 84,0 40,86 -50,116 -150,126 -240,108 -308,62"),
    fin: sh("44,8 22,-18 -20,-74 -84,-132 -150,-158 -172,-122 -150,-62 -104,-12 -46,16")
};
const VN = 6, vx = new Float32Array(VN + 1), vy = new Float32Array(VN + 1);
// the cloak: arm tips on a rim that opens and closes, skin sagging between them
function rimOf(x0, R0, open, t) { for (let i = 0; i <= VN; i++) { const a = (i / VN * 2 - 1) * open, r = R0 * (1 + .04 * sin(t * 1.4 + i * 1.9)); vx[i] = x0 + r * cos(a); vy[i] = r * sin(a) * .92; } }
function cloak(c, x1, y1, sag, squash) {
    c.beginPath(); c.moveTo(x1, -y1); c.quadraticCurveTo(vx[0] * .46, vy[0] * .46, vx[0], vy[0]);
    for (let i = 1; i <= VN; i++) c.quadraticCurveTo((vx[i] + vx[i - 1]) / 2 + sag, (vy[i] + vy[i - 1]) / 2 * squash, vx[i], vy[i]);
    c.quadraticCurveTo(vx[VN] * .46, vy[VN] * .46, x1, y1); c.closePath();
}
ART.vampire = (c, t) => {
    const p = pal(c, "vampire", ({ m, lin, rad, rim }) => ({
        mantle: lin(0, -132, 0, 126, m("#D2574A", "#B9423C"), m("#93282B", "#761C23"), m("#5A151C", "#410E17")), web: lin(-110, 0, 380, 0, m("#93282B", "#761C23", 0), [.24, m("#93282B", "#761C23", .9)], [.6, m("#701B21", "#58131A")], m("#B9423C", "#9B2E30")), inn: lin(120, 0, 420, 0, m("#1D0509", "#120306"), m("#4B1016", "#350B12")),
        ribs: lin(0, 0, 300, 0, m("#DD6A5B", "#C94C47", 0), m("#DD6A5B", "#C94C47", .65)), fin: lin(30, 10, -130, -120, m("#93282B", "#761C23", 0), [.3, m("#A93A36", "#8E2B2C")], m("#DD6A5B", "#C94C47")), eye: rad(-8, -8, 2, 46, "#E4FCFF", "#63CEFF", "#1262B4"), cir: m("#F0AE99", "#E08F7D", .9), rim: rim(-132, 40), fil: m("#F3C9BC", "#D9A79C", .7), tip: m("#DD6A5B", "#C94C47"), farfin: lin(20, 0, -140, -130, m("#7A2024", "#5C151C"), m("#B9423C", "#9B2E30"))
    }));
    const w = t * 1.2, o = .92 + .22 * sin(w), r = 380 - 30 * sin(w); c.translate(-40 - 8 * sin(w), sin(w - .5) * 14); c.rotate(-.14 + sin(w * .5) * .04);
    c.strokeStyle = p.fil; c.lineWidth = 4; c.beginPath(); thread(c, 120, 90, .9, 430, -1.5, 1, 6, t * .8); c.stroke();
    put(c, -170, -96, .22 + .3 * sin(w * 2)); F(c, VAM.fin, p.farfin); R(c, VAM.fin, p.rim, 5); c.restore();
    // looking a little way into the cloak: the far rim first, with the soft spines that line each arm
    rimOf(0, r, o, t); cloak(c, 0, 80, 46, 1.04); c.fillStyle = p.inn; c.fill();
    c.strokeStyle = p.cir; c.lineWidth = 4; c.beginPath(); for (let i = 1; i < VN; i++) for (let k = 0; k < 5; k++) { const u = .74 + k * .055, x = vx[i] * u, y = vy[i] * u; c.moveTo(x, y); c.lineTo(x + 14, y + (i < 3 ? 13 : -13)); } c.stroke();
    F(c, VAM.mantle, p.mantle); R(c, VAM.mantle, p.rim, 10);
    cloak(c, -110, 122, -118, .98); c.fillStyle = p.web; c.fill();
    c.strokeStyle = p.ribs; c.lineWidth = 11; c.beginPath(); for (let i = 0; i <= VN; i++) { const s = i / VN * 2 - 1; c.moveTo(-10, s * 92); c.quadraticCurveTo(vx[i] * .52, vy[i] * .6, vx[i], vy[i]); } c.stroke();
    for (let i = 0; i <= VN; i++) { limb(c, vx[i], vy[i], (i / VN * 2 - 1) * o * .9, 58, 13, 3, .6 * sin(t + i), .4, 3, w * 1.4 + i, p.tip); glow(c, "#5CC8FF", tx, ty, 46, .3 + .6 * D * (.6 + .4 * sin(t * 2.1 + i * 2.4))); }
    put(c, -176, 62, -.16 - .34 * sin(w * 2), 1.06, -1.06); F(c, VAM.fin, p.fin); c.restore();
    put(c, -40, -16, 0); glow(c, "#4DB9FF", 0, 0, 120, .2 + .3 * D); dot(c, 0, 0, 51, p.inn); dot(c, 0, 0, 44, p.eye); dot(c, 5, 0, 19, "#081018"); dot(c, 14, -14, 9, "rgba(255,255,255,.95)"); c.restore();
};

const SPE = {
    body: sh("478,58! 494,20 498,-40 484,-104 440,-134 320,-144 180,-142 40,-140 -70,-132 -124,-130 -164,-126 -196,-106 -222,-100 -250,-84 -276,-78 -320,-54 -440,-12! -440,12! -340,44 -220,88 -80,128 60,142 180,130 262,100 300,74! 380,68 440,68"),
    jaw: sh("272,80! 340,80 420,76 470,76 482,86 460,98 380,104 300,112 240,116!"),
    fluke: sh("24,-10! -18,-24 -58,-68 -96,-122! -92,-62 -72,-2! -86,40 -104,90! -54,50 -12,20 24,10!"),
    fin: sh("-28,0 0,-26 50,-34 104,-20 134,20! 96,40 46,36 0,26"),
    folds: ["-20,-60 -120,-54 -220,-40 -300,-24", "20,-20 -90,-18 -200,-12 -310,-4", "-10,22 -110,24 -210,26 -300,20", "40,60 -60,64 -160,60 -240,50", "90,-84 0,-90 -90,-88 -170,-72"].map((s) => sh(s, true)),
    scar: ["430,-60 380,-90 330,-94", "460,-20 420,-36 384,-34", "350,-40 300,-20 270,14", "410,10 370,24 330,24"].map((s) => sh(s, true)), belly: sh("300,78! 180,94 40,98 -100,84 -230,52 -380,18! -300,80 -100,140 60,156 200,146!")
};
ART.spermwhale = (c, t) => {
    const p = pal(c, "spermwhale", ({ m, lin, rim }) => ({
        body: lin(0, -144, 0, 142, m("#7C8C98", "#6E8091"), m("#4C5B68", "#3A4958"), m("#5F6E79", "#475665")), belly: m("#A9B6BB", "#74869A", .35), jaw: lin(0, 76, 0, 116, m("#D9DEDC", "#A9B5BE"), m("#7F8D96", "#566574")), tooth: m("#FFFDF0", "#E3E6DE"), lip: m("#E3E8E4", "#AAB8C2", .8),
        fin: lin(0, -110, 0, 80, m("#657684", "#526577"), m("#3E4D59", "#2C3946")), pec: lin(-20, 0, 60, 0, m("#5F6E79", "#475665"), m("#3E4D59", "#2F3C49")), line: m("#2F3C47", "#1E2933", .5), scar: m("#D3DCDF", "#A9BAC8", .4), rim: rim(-146, 10)
    }));
    const w = t * 1.2; c.scale(.94, .94); c.rotate(.05 + sin(w - 1) * .02); c.translate(16, sin(w) * 6);
    swim(120, 62, 1.7, w); const y = spine(-430), r = lean(-430);
    put(c, 150, 104, 2.3 + sin(w * .6) * .1, .85, .85); W = null; F(c, SPE.fin, p.line); c.restore();
    put(c, -430, y, r + sin(w - 2.3) * .18, 1.05, .8 + .24 * sin(w - 1)); F(c, SPE.fluke, p.fin); R(c, SPE.fluke, p.rim, 6); c.restore();
    put(c, 262, 92, .03 + .05 * (1 + sin(t * .5))); c.translate(-262, -92); F(c, SPE.jaw, p.jaw); c.fillStyle = p.tooth; c.beginPath(); for (let i = 0; i < 9; i++) { const u = 330 + i * 16; c.moveTo(u, 80); c.lineTo(u + 4, 66); c.lineTo(u + 9, 80); } c.fill(); c.restore();
    W = swimmer; F(c, SPE.body, p.body); inside(c, SPE.body); F(c, SPE.belly, p.belly); for (const s of SPE.folds) L(c, s, p.line, 7); c.restore(); for (const s of SPE.scar) L(c, s, p.scar, 3); W = null;
    c.strokeStyle = p.scar; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 4; i++) { const u = 372 + (i % 2) * 34, v = -10 - i * 24; c.moveTo(u + 11, v); c.arc(u, v, 11, 0, 7); } c.stroke();
    W = swimmer; R(c, SPE.body, p.rim, 11); W = null; c.strokeStyle = p.lip; c.lineWidth = 6; c.beginPath(); c.moveTo(302, 74); c.quadraticCurveTo(390, 66, 474, 60); c.stroke();
    oval(c, 214, 50, 22, 13, .2, p.line); eye(c, 214, 49, 9, p.scar); put(c, 158, 96, 2.02 + sin(w * .6 + .4) * .14); F(c, SPE.fin, p.pec); c.restore();
};

const LEA = {
    shell: sh("250,-10 214,-92 110,-146 -40,-156 -190,-118 -330,-48 -470,30! -330,52 -170,74 10,80 160,62 236,30"),
    ridge: ["236,-52 150,-112 0,-132 -180,-94 -460,28", "246,-28 150,-70 0,-86 -180,-54 -460,29", "248,-4 150,-24 0,-34 -180,-16 -460,30", "240,20 150,22 0,18 -180,22 -460,31"].map((s) => sh(s, true)),
    under: sh("230,20! 160,58 0,74 -180,68 -400,38 -260,86 -60,110 110,100 210,66!"),
    head: sh("196,-40! 256,-68 320,-92 392,-88 440,-54 456,-12! 440,-4 446,14! 400,36 330,44 260,48 200,46!"),
    flip: sh("-20,0 0,-46 90,-70 220,-74 350,-40 460,40 520,132! 420,92 300,48 170,36 70,42 0,42"),
    back: sh("0,-28! 70,-50 150,-36 192,14! 130,42 60,40 0,26!"),
    spots: Array.from({ length: 34 }, (_, i) => [-360 + (i * 197) % 580, -112 + (i * 83) % 150, 5 + (i * 5) % 7])
};
ART.leatherback = (c, t) => {
    const p = pal(c, "leatherback", ({ m, lin, rim }) => ({
        shell: lin(0, -156, 0, 84, m("#4A6D86", "#4B6C88"), m("#21394C", "#1C3144"), m("#152838", "#111F2D")), ridge: m("#A9C8D6", "#82AACB", .7), under: m("#E2D3CF", "#8E95A5"), skin: lin(0, -92, 0, 60, m("#3F5F77", "#3B5A74"), m("#1F3546", "#1A2C3D"), m("#7C8B95", "#4D6073")), flip: lin(-20, -60, 300, 90, m("#36566E", "#33526C"), m("#182C3C", "#142433")),
        far: m("#1B3244", "#152635"), spot: m("#F2FAF8", "#C6DBE8", .8), pink: m("#F2A9A0", "#D98E92", .75), line: m("#0F1E2A", "#08121B", .8), rim: rim(-156, 0)
    }));
    const w = t * 1.5, b = stroke(w), n = stroke(w - .55); c.translate(0, b * 14 - 30); c.rotate(.04 + n * .03); c.scale(.84, .84);
    put(c, 150, -36, -2.12 + b * .5, .76, .76); flex(520, -n * 80); F(c, LEA.flip, p.far); W = null; c.restore();
    put(c, -300, 34, 2.8 + n * .14, .76, .76); F(c, LEA.back, p.far); c.restore(); F(c, LEA.under, p.under);
    c.save(); c.translate(0, -b * 5); F(c, LEA.head, p.skin); R(c, LEA.head, p.rim, 7); for (let i = 0; i < 9; i++) dot(c, 262 + (i * 47) % 130, -58 + (i * 31) % 84, 4 + i % 4, p.spot); oval(c, 338, -76, 20, 8, -.1, p.pink); c.strokeStyle = p.line; c.lineWidth = 4; c.beginPath(); c.moveTo(442, -4); c.quadraticCurveTo(390, 6, 346, 22); c.stroke(); eye(c, 392, -36, 12, p.line, "#04080C"); c.restore();
    put(c, -270, 44, 2.56 - n * .16); F(c, LEA.back, p.flip); c.restore();
    put(c, 156, 6, 1.78 + b * .6); flex(520, -n * 120); F(c, LEA.flip, p.flip); for (let i = 0; i < 12; i++) { W(40 + i * 34, -34 + (i * 23) % 58 + (i > 8 ? (i - 8) * 18 : 0)); dot(c, wx, wy, 4 + i % 4, p.spot); } W = null; c.restore();
    F(c, LEA.shell, p.shell); inside(c, LEA.shell); for (const s of LEA.spots) dot(c, s[0], s[1], s[2], p.spot); c.restore(); for (const s of LEA.ridge) L(c, s, p.ridge, 7); R(c, LEA.shell, p.rim, 10);
};

/* ---------- the midnight zone and the abyss ---------- */
// the top of a rise in the seafloor, fading out below, for animals that stand on something
const HILL = sh("-500,64! -420,26 -300,6 -140,-4 40,2 200,-6 340,8 440,30 500,64! 400,190 200,260 -200,260 -400,190"), HILL_TOP = sh("-500,64! -420,26 -300,6 -140,-4 40,2 200,-6 340,8 440,30 500,64", true);
function ground(c, y, mud, sx = 1) {
    const p = pal(c, mud ? "mud" : "rock", ({ m, rad, lin }) => {
        const k = mud ? ["#A39C7E", "#6D6F72", "#6E6F62", "#3C444E"] : ["#75838C", "#4C5B6C", "#44525D", "#273342"];
        return { g: rad(0, -120, 60, 430, m(k[0], k[1]), [.42, m(k[2], k[3], .9)], [.72, m(k[2], k[3], .3)], m(k[2], k[3], 0)), e: lin(-460, 0, 460, 0, m("#F0EBD0", "#A9BCD0", 0), m("#F0EBD0", "#A9BCD0", .55), m("#F0EBD0", "#A9BCD0", 0)), s: m("#2E3A44", "#141D28", .4) };
    });
    put(c, 0, y, 0, sx, 1); F(c, HILL, p.g); L(c, HILL_TOP, p.e, 4);
    c.fillStyle = p.s; c.beginPath(); for (let i = 0; i < 14; i++) { const u = -290 + (i * 157) % 590, v = 22 + (i * 47) % 58, r = 4 + (i * 5) % 8; c.moveTo(u + r * 1.8, v); c.ellipse(u, v, r * 1.8, r * .7, 0, 0, 7); } c.fill(); c.restore();
}

const VIP = {
    body: sh("438,-46! 412,-78 362,-104 296,-114 180,-102 0,-80 -200,-52 -360,-24 -448,-9! -448,13! -330,36 -120,64 80,84 200,88 262,72! 292,30! 352,2 408,-20!"),
    jaw: sh("250,40! 300,64 370,96 430,106 456,92! 452,122 414,142 344,136 264,110 214,84!"),
    gape: sh("290,28! 352,2 408,-20! 452,92! 372,98 300,68!"),
    tail: sh("16,-10! -30,-40 -96,-72! -70,-6! -96,70! -34,40 16,12!"),
    anal: sh("-250,46! -300,92 -368,92! -352,54 -366,30!"), pel: sh("0,0! -40,46 -92,84! -78,40 -56,-4!"),
    scales: Array.from({ length: 20 }, (_, i) => [-400 + (i % 10) * 62 + (i > 9 ? 31 : 0), (i > 9 ? 12 : -26) + (i % 10) * -1.2])
};
ART.viperfish = (c, t) => {
    const p = pal(c, "viperfish", ({ m, lin, rim }) => ({
        body: lin(0, -114, 0, 90, m("#6C93A8", "#6FA0BE"), m("#38586E", "#2C4C66"), m("#1D3242", "#12202F")), scale: m("#BFE6EC", "#9FDCF2", .22), jaw: lin(0, 40, 0, 142, m("#38586E", "#34566F"), m("#1D3242", "#13212F")), gape: m("#1A0B12", "#12060C"), tooth: "#F2FBFF",
        fin: m("#7FA7B8", "#5F8CA8", .6), line: m("#13222E", "#0A141E", .7), rim: rim(-114, 20), ray: m("#A9C7D2", "#7DA6BE"), ring: m("#CFEBD8", "#BFE8E0")
    }));
    const w = t * 1.7, g = .5 + .5 * sin(t * .7); c.translate(14, 26 + sin(w) * 8); c.scale(.92, .92); c.rotate(-.05 + sin(w - .6) * .03);
    swim(250, 62, 3, w * 1.3);
    put(c, -446, spine(-446), lean(-446) + .25 * sin(w * 1.3 - 3), 1, .86); W = null; F(c, VIP.tail, p.fin); c.restore();
    put(c, 60, 76, .2 + .1 * sin(w)); F(c, VIP.pel, p.fin); c.restore(); W = swimmer; F(c, VIP.anal, p.fin);
    F(c, VIP.gape, p.gape);
    c.fillStyle = p.tooth; c.beginPath(); // the upper teeth, behind the great lower fangs
    for (let i = 0; i < 4; i++) { const u = 400 - i * 26, v = -20 + i * 10; c.moveTo(u, v); c.quadraticCurveTo(u + 6, v + 26, u - 4 - i, v + 56 - i * 9); c.quadraticCurveTo(u - 10, v + 22, u - 11, v + 2); } c.fill();
    F(c, VIP.body, p.body); inside(c, VIP.body); for (const s of VIP.scales) { const y = spine(s[0]); c.fillStyle = p.scale; c.beginPath(); c.moveTo(s[0] - 27, s[1] + y); c.lineTo(s[0], s[1] - 17 + y); c.lineTo(s[0] + 27, s[1] + y); c.lineTo(s[0], s[1] + 17 + y); c.fill(); } c.restore();
    R(c, VIP.body, p.rim, 8); W = null;
    put(c, 262, 52, .1 * g); c.translate(-262, -52); F(c, VIP.jaw, p.jaw); R(c, VIP.jaw, p.ray, 3);
    c.fillStyle = p.tooth; c.beginPath(); for (let i = 0; i < 4; i++) { const u = 446 - i * 34, v = 100 - i * 4 - (i ? 0 : 4), l = i ? 78 - i * 14 : 196; c.moveTo(u + 6, v); c.quadraticCurveTo(u + (i ? 8 : 26), v - l * .5, u - (i ? 6 : 8), v - l); c.quadraticCurveTo(u + (i ? -2 : 6), v - l * .45, u - 7, v + 2); } c.fill(); c.restore();
    eye(c, 340, -58, 30, p.ring, "#0B1418");
    c.strokeStyle = p.ray; c.lineWidth = 5; const a = sin(t * .9) * 26, b = cos(t * .7) * 16; c.beginPath(); c.moveTo(150, -98); c.bezierCurveTo(130, -230, 260, -300, 380 + a, -236 + b); c.stroke();
    glow(c, "#7FE3FF", 382 + a, -234 + b, 90, .5 + .45 * D); dot(c, 382 + a, -234 + b, 8, "#EAFDFF");
    for (let i = 0; i < 15; i++) { const u = 220 - i * 46, y = 74 - Math.max(0, i - 3) * 4.4 + spine(u), k = .5 + .5 * sin(t * 1.6 - i * .5); glow(c, "#5FC4FF", u, y, 26, .3 + .5 * D * k); dot(c, u, y, 5, "#CFF4FF"); }
    glow(c, "#8FEFFF", 372, -20, 40, .3 + .4 * D);
};

const ANG = {
    body: sh("318,-88! 292,-150 226,-204 110,-244 -30,-240 -170,-196 -280,-116 -372,-44! -372,52! -290,136 -170,212 -20,254 130,252 262,204 352,120 396,14! 330,60 236,84 150,62 118,10 150,-40 230,-78!"),
    gape: sh("318,-88! 230,-78 150,-40 118,10 150,62 236,84 330,60 396,14! 372,-40"),
    lip: sh("318,-88! 230,-78 150,-40 118,10 150,62 236,84 330,60 396,14!", true),
    tail: sh("20,-40! -40,-74 -122,-104! -128,-52 -142,0 -126,56 -114,108! -40,78 20,46!"),
    dorsal: sh("-196,-178! -250,-232 -318,-236! -314,-168 -330,-86!"), anal: sh("-196,196! -250,240 -314,236! -308,170 -326,96!"),
    pec: sh("30,0 6,-34 -56,-48 -108,-36! -98,-4 -110,34! -60,46 6,32")
};
ART.angler = (c, t) => {
    const p = pal(c, "angler", ({ m, lin, rad, rim }) => ({
        body: rad(250, -120, 20, 620, m("#8A6E62", "#6E5A5C"), m("#54413F", "#3A2F38"), m("#2C2329", "#171520"), m("#1E1A20", "#0D0D16")), gape: rad(250, 0, 10, 170, "#3A0F18", "#14050A"), fin: m("#6B5650", "#463C46", .85), ray: m("#A08A7E", "#75687A", .5), tooth: m("#F6F3E4", "#DDE9EC"),
        line: m("#1A1216", "#07060B", .6), rod: m("#6B5650", "#5A4C56"), wart: m("#A58A7C", "#7C6872", .3), rim: rim(-244, 20), ring: m("#C9D4C0", "#93A9AC")
    }));
    const w = t * 1.1, b = sin(w), lx0 = 402 + 20 * sin(t * .8), ly0 = -214 + 16 * cos(t * 1.1), pulse = .75 + .25 * sin(t * 2.3); c.translate(-20, b * 12 + 10); c.rotate(-.04 + sin(w - .8) * .03);
    swim(-120, 26, 1.2, w * 1.5);
    put(c, -366, 4 + spine(-366), lean(-366) + .22 * sin(w * 1.5 - 1), .9 + .1 * b); W = null; F(c, ANG.tail, p.fin); c.strokeStyle = p.ray; c.lineWidth = 5; c.beginPath(); for (let i = -3; i < 4; i++) { c.moveTo(-6, i * 12); c.lineTo(-122, i * 29); } c.stroke(); c.restore(); W = swimmer;
    F(c, ANG.dorsal, p.fin); F(c, ANG.anal, p.fin); F(c, ANG.gape, p.gape);
    c.fillStyle = p.tooth; c.beginPath(); // long thin teeth, no two alike, like a cage
    for (let i = 0; i < 8; i++) { const s = i / 7, u = 306 - s * 150, v = -82 + s * s * 56, l = 96 - s * 48 + (i % 2) * 18; c.moveTo(u + 7, v - 4); c.quadraticCurveTo(u + 8, v + l * .5, u + 14 - s * 10, v + l); c.quadraticCurveTo(u - 4, v + l * .4, u - 8, v + 3); }
    for (let i = 0; i < 9; i++) { const s = i / 8, u = 384 - s * 210, v = 26 + 56 * sin(s * 2.3) - s * 18, l = 116 - s * 62 - (i % 2) * 22; c.moveTo(u + 7, v + 6); c.quadraticCurveTo(u + 6, v - l * .5, u - 8, v - l); c.quadraticCurveTo(u - 6, v - l * .4, u - 8, v + 8); } c.fill();
    F(c, ANG.body, p.body); c.fillStyle = p.wart; c.beginPath(); for (let i = 0; i < 20; i++) { const u = -240 + (i * 97) % 440, v = -170 + (i * 61) % 360, r = 5 + (i * 7) % 8; if (u > 70 && v > -90 && v < 110) continue; c.moveTo(u + r, v); c.arc(u, v, r, 0, 7); } c.fill();
    c.strokeStyle = p.line; c.lineWidth = 7; c.beginPath(); c.moveTo(-40, -110); c.quadraticCurveTo(-90, 0, -30, 120); c.stroke(); L(c, ANG.lip, p.line, 10); R(c, ANG.body, p.rim, 12); W = null;
    c.strokeStyle = p.rod; c.lineWidth = 12; c.beginPath(); c.moveTo(196, -210); c.bezierCurveTo(200, -330, 330, -350, lx0, ly0 - 14); c.stroke(); c.lineWidth = 5; c.strokeStyle = p.ray; c.stroke();
    glow(c, "#A6F7E4", lx0, ly0, 300, (.28 + .3 * D) * pulse); glow(c, "#5FE8D8", lx0, ly0, 110, .95 * pulse); dot(c, lx0, ly0, 21, "#D7FFF4"); dot(c, lx0 + 4, ly0 - 4, 10, "#FFFFFF");
    c.strokeStyle = "#BFFFF0"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(lx0, ly0 + 16); c.quadraticCurveTo(lx0 - 8 + i * 8, ly0 + 34, lx0 - 16 + i * 16 + 5 * sin(t * 2 + i), ly0 + 48); } c.stroke();
    dot(c, 196, -132, 23, p.line); eye(c, 196, -132, 17, p.ring);
    put(c, -84, 30, .1 + .3 * sin(w * 1.8)); F(c, ANG.pec, p.fin); c.strokeStyle = p.ray; c.lineWidth = 4; c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(-6, i * 9); c.lineTo(-96, i * 15); } c.stroke(); c.restore();
};

const GUL = {
    body: sh("486,-128! 420,-158 300,-164 180,-142 60,-108 -60,-72 -180,-46 -320,-24 -500,-3! -500,3! -340,16 -220,26 -130,46 -40,110 60,178 190,216 320,204 420,160 462,112! 392,60 372,-10 402,-80"),
    top: sh("486,-128! 420,-158 300,-164 180,-142 60,-108 -60,-72 -180,-46 -320,-24 -500,-3! -320,-10 -160,-18 -20,-34 120,-72 280,-112 400,-122"),
    gape: sh("486,-128! 402,-80 372,-10 392,60 462,112! 496,40 504,-50"),
    pleats: ["400,146 280,170 140,150 20,96 -90,34", "386,96 280,116 160,102 40,60 -80,12", "376,42 270,56 150,44 40,18 -70,-8", "372,-14 270,-8 160,-14 60,-26 -50,-38"].map((s) => sh(s, true)),
    fin: sh("-40,-76! -140,-92 -260,-60 -330,-24! -240,-34 -140,-52")
};
ART.gulper = (c, t) => {
    const p = pal(c, "gulper", ({ m, lin, rad, rim }) => ({
        body: lin(60, -160, -40, 216, m("#5E4A58", "#4E4256"), m("#3A2B38", "#2C2434"), m("#6E5560", "#54465C")), top: m("#2A1F2A", "#1B1622"), gape: rad(480, 0, 10, 160, "#090408", "#3C1C2A"), pleat: m("#A98593", "#8E7A98", .4), lip: m("#B08E98", "#9A86A6", .9), fin: m("#7A6270", "#5F5270", .6), rim: rim(-166, 10)
    }));
    const w = t * 1.5, o = sin(t * .8); c.translate(20, sin(w * .6) * 10); c.rotate(.02 + sin(w * .5) * .03);
    bx = 60; bl = 560; ba = 96; bk = 5.2; bp = w * 1.6;
    // the pouch fills and sags while the tail keeps swimming
    W = (x, y) => { wx = x; wy = y + spine(x) + (x > -120 && y > 0 ? y * .12 * o * Math.min(1, (x + 120) / 260) : 0); };
    F(c, GUL.fin, p.fin); F(c, GUL.gape, p.gape); F(c, GUL.body, p.body); inside(c, GUL.body); for (const s of GUL.pleats) L(c, s, p.pleat, 6); F(c, GUL.top, p.top); c.restore(); R(c, GUL.body, p.rim, 9); L(c, GUL.gape, p.lip, 5);
    W = null; dot(c, 428, -136, 11, p.lip); dot(c, 430, -137, 6.5, "#050308");
    const y = spine(-496), k = .55 + .45 * sin(t * 3.1); glow(c, "#FF5C93", -494, y, 130, (.4 + .55 * D) * (.5 + .5 * k)); glow(c, "#FFB3CC", -494, y, 42, .5 + .5 * k); dot(c, -494, y, 7, "#FFE3EC");
    for (let i = 0; i < 6; i++) glow(c, "#FF6E9E", -200 - i * 46, spine(-200 - i * 46), 16, .3 + .4 * D);
};

const YET = {
    shell: sh("76,-10! 44,-44 -20,-84 -100,-104 -184,-92 -240,-46 -248,16 -198,58 -110,74 -20,62 44,28"),
    tail: sh("-206,-62! -266,-62 -314,-24 -312,22 -262,50 -200,50!"),
    claw: sh("-14,0 6,-28 60,-40 118,-32 170,-2! 116,-6 82,2! 116,14 158,30! 104,46 48,40 4,28")
};
// one hairy arm: shoulder, elbow, wrist, claw, with bristles that sway
function yetiArm(c, x0, y0, x1, y1, x2, y2, a, t, col, hair, k) {
    c.strokeStyle = hair; c.lineWidth = 5 * k; c.lineCap = "butt"; c.beginPath();
    for (let g = 0; g < 2; g++) {
        const ax = g ? x1 : x0, ay = g ? y1 : y0, l = Math.hypot(g ? x2 - x1 : x1 - x0, g ? y2 - y1 : y1 - y0), ux = (g ? x2 - x1 : x1 - x0) / l, uy = (g ? y2 - y1 : y1 - y0) / l;
        for (let i = 0, n = Q ? 30 : 18; i < n; i++) { const s = (i + .5) / n, d = i % 2 ? 1 : -1, h = (52 + ((i * 7) % 5) * 7) * k, sw = .5 + .3 * sin(t * 1.5 + i * .4 + g), qx = ax + ux * l * s, qy = ay + uy * l * s; c.moveTo(qx, qy); c.quadraticCurveTo(qx - uy * d * h * .7, qy + ux * d * h * .7, qx - uy * d * h + ux * h * sw, qy + ux * d * h + uy * h * sw); }
    }
    for (let i = 0; i < 16; i++) { const u = -6 + i * 9.6, d = i % 2 ? 1 : -1, h = (62 - i * .8) * k, ca = cos(a), sa = sin(a), v = d * 10, e = u + 22 + 8 * sin(t * 1.5 + i * .5), q = d * h * 1.15; c.moveTo(x2 + u * ca - v * sa, y2 + u * sa + v * ca); c.lineTo(x2 + e * ca - q * sa, y2 + e * sa + q * ca); }
    c.stroke(); c.lineCap = "round"; c.strokeStyle = col; c.lineWidth = 46 * k; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 10, x1, y1); c.stroke(); c.lineWidth = 40 * k; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    put(c, x2, y2, a, k, k); F(c, YET.claw, col); c.restore();
}
ART.yeticrab = (c, t) => {
    const p = pal(c, "yeticrab", ({ m, lin, rim }) => ({
        shell: lin(0, -104, 0, 74, m("#FFFDF2", "#F3F3EC"), m("#EFE2C4", "#CFC8B8"), m("#B19E7C", "#7D7C80")), arm: m("#FFF6DD", "#EFE9D8"), far: m("#C4B594", "#908F90"), hair: m("#FFFDEB", "#F7F0DA", .8), hairFar: m("#D8CBA9", "#A3A1A0", .6), leg: m("#E3D3B0", "#BDB6A8"), legFar: m("#A79B86", "#6B6E78"), line: m("#8E7F62", "#55575F", .6), rim: rim(-104, 20)
    }));
    const s = sin(t * .9), s2 = sin(t * .9 + 1.4); ground(c, 176, false); c.translate(-80, 40 + 4 * sin(t * 1.3));
    const leg = (x, y, kx, ky, fx, fy, w0, col) => { c.strokeStyle = col; c.lineWidth = w0; c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.stroke(); c.lineWidth = w0 * .62; c.beginPath(); c.moveTo(kx, ky); c.quadraticCurveTo((kx + fx) / 2 + 12, (ky + fy) / 2 - 10, fx, fy); c.stroke(); };
    for (let i = 0; i < 3; i++) leg(-20 - i * 62, -70, -24 - i * 100, -150 + i * 22, -70 - i * 136, -96 + i * 34, 18, p.legFar);
    yetiArm(c, 10, -34, 190, -176 + s * 18, 372, -128 + s2 * 26, .32 + s2 * .14, t, p.far, p.hairFar, .86);
    F(c, YET.tail, p.leg); L(c, YET.tail, p.line, 4); F(c, YET.shell, p.shell);
    c.strokeStyle = p.line; c.lineWidth = 5; c.beginPath(); c.moveTo(-34, -80); c.quadraticCurveTo(-74, -6, -40, 58); c.moveTo(-128, -100); c.quadraticCurveTo(-164, -10, -128, 70); c.moveTo(-94, -46); c.quadraticCurveTo(-66, -34, -56, -8); c.stroke(); R(c, YET.shell, p.rim, 9);
    for (let i = 0; i < 3; i++) leg(-6 - i * 74, 50 - i * 2, 6 - i * 108, 100 - i * 8, -34 - i * 136, 168 - i * 6, 25, p.leg);
    c.strokeStyle = p.arm; c.lineWidth = 4; c.beginPath(); c.moveTo(60, -20); c.quadraticCurveTo(150, -80, 236, -40 + 14 * s); c.moveTo(64, -8); c.quadraticCurveTo(160, -40, 250, 0 + 14 * s2); c.stroke();
    yetiArm(c, 20, 26, 196, 74 + s2 * 12, 380, 26 + s * 24, -.1 + s * .14, t + 1, p.arm, p.hair, 1);
};

const SEA = {
    body: sh("462,-72 492,-26 508,36 500,88 474,98 452,74 440,52! 420,70 376,88 316,112 200,150 60,162 -90,146 -240,98 -350,48 -420,22! -420,-22! -340,-54 -220,-96 -70,-128 90,-138 230,-132 330,-124 404,-112 440,-96"),
    belly: sh("440,52! 376,78 300,86 160,96 0,98 -160,84 -330,36! -240,110 -90,160 60,174 200,162 330,118!"),
    hind: sh("20,-16! -30,-30 -84,-68 -124,-72! -112,-40 -128,-12! -86,4 -30,14 20,16!"),
    fin: sh("-30,0 0,-38 60,-46 130,-22 178,30! 146,40 132,56! 104,48 90,60! 60,44 0,36"),
    folds: ["330,-114 300,-40 318,60", "272,-126 236,-40 256,90", "420,20 380,16 350,30"].map((s) => sh(s, true))
};
ART.elephantseal = (c, t) => {
    const p = pal(c, "elephantseal", ({ m, lin, rim }) => ({
        body: lin(0, -138, 0, 164, m("#B0906C", "#A08A7E"), m("#7A614A", "#665450"), m("#A48A6C", "#7E6D68")), belly: m("#E9D6B2", "#B7A79C", .55), fin: lin(-20, 0, 150, 0, m("#7E6A56", "#5F5862"), m("#4A3D33", "#38333E")), line: m("#3E3128", "#26222C", .45), nose: m("#5B4A3D", "#474049"), rim: rim(-138, 20), whis: m("#F4E9D0", "#C8CCD8", .7)
    }));
    const w = t * 1.6; c.scale(.95, .95); c.rotate(.12 + sin(w - 1) * .03); c.translate(10, sin(w) * 8); swim(200, 50, 1.6, w);
    const y = spine(-414), r = lean(-414); put(c, 178, 116, 2.2 + .12 * sin(w * .7), .86, .86); W = null; F(c, SEA.fin, p.nose); c.restore();
    put(c, -414, y - 6, r + .1 + .24 * sin(w - 2.2)); F(c, SEA.hind, p.fin); c.restore(); put(c, -414, y + 8, r - .1 + .24 * sin(w - 1.6), 1, -1); F(c, SEA.hind, p.fin); R(c, SEA.hind, p.rim, 5); c.restore();
    W = swimmer; F(c, SEA.body, p.body); inside(c, SEA.body); F(c, SEA.belly, p.belly); for (const s of SEA.folds) L(c, s, p.line, 7); c.restore(); R(c, SEA.body, p.rim, 11); W = null;
    c.strokeStyle = p.line; c.lineWidth = 6; c.beginPath(); c.moveTo(440, 54); c.quadraticCurveTo(406, 54, 378, 36); c.moveTo(470, -58); c.quadraticCurveTo(436, -30, 442, 14); c.moveTo(492, -24); c.quadraticCurveTo(462, -4, 462, 36); c.moveTo(505, 20); c.quadraticCurveTo(482, 30, 478, 56); c.stroke(); oval(c, 492, 82, 9, 7, .4, p.line);
    c.strokeStyle = p.whis; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(438, 36 + i * 5); c.quadraticCurveTo(420, 66 + i * 8, 396 - i * 8, 78 + i * 13 + 3 * sin(t * 2 + i)); } c.stroke();
    dot(c, 392, -34, 20, p.nose); eye(c, 393, -35, 15); put(c, 186, 92, 2.36 + .16 * sin(w * .7 + .5)); F(c, SEA.fin, p.fin); c.restore();
};

const BEA = {
    body: sh("496,20! 462,4 424,-16 386,-50 320,-80 200,-102 50,-110 -90,-100 -200,-80 -320,-44 -440,-10! -440,12! -330,36 -180,72 -20,100 140,106 280,92 380,66 440,50 486,42!"),
    pale: sh("496,20! 462,4 424,-16 386,-50 320,-80 200,-102 80,-108! 130,-70 200,-34 262,-18 300,30 360,56 440,54 488,44!"),
    dorsal: sh("-150,-88! -196,-122 -238,-132! -232,-106 -246,-66!"),
    fluke: sh("22,-9! -20,-22 -64,-58 -104,-96! -84,-30 -86,0 -88,36 -104,80! -60,46 -14,18 22,9!"),
    fin: sh("-24,0 0,-22 50,-28 96,-14 122,18! 84,32 42,28 0,22"),
    scar: ["120,-60 40,-20 -60,10", "60,-84 0,-50 -40,-20", "-60,-70 -150,-20 -260,10", "10,10 -90,50 -160,56", "200,-20 120,30 60,70", "-120,-50 -200,-40 -290,-20", "170,40 90,50 10,86", "-180,40 -240,0 -300,-30", "90,-10 -10,-6 -110,-30"].map((s) => sh(s, true)),
    mouth: sh("492,30 440,30 396,34 366,22", true)
};
ART.beakedwhale = (c, t) => {
    const p = pal(c, "beakedwhale", ({ m, lin, rim }) => ({
        body: lin(0, -110, 0, 106, m("#B98A66", "#A98978"), m("#7E563F", "#6B5049"), m("#5E4236", "#463741")), pale: lin(496, 0, 120, -40, m("#FBF3E2", "#EDEAE6"), m("#F3E3C6", "#D8CEC6", .92), m("#D9B48E", "#B79A8A", 0)), fin: m("#5B3E31", "#46363B"), pec: lin(-20, 0, 60, 0, m("#7E563F", "#6B5049"), m("#543A2F", "#413238")), scar: m("#F6E6CC", "#D9CBC6", .5), line: m("#3E2A22", "#2A2026", .55), rim: rim(-112, 10)
    }));
    const w = t * 1.35; c.scale(.94, .94); c.rotate(.1 + sin(w - 1) * .025); c.translate(18, sin(w) * 7); swim(180, 58, 1.7, w);
    const y = spine(-430), r = lean(-430); put(c, 206, 84, 2.36 + .1 * sin(w * .6), .85, .85); W = null; F(c, BEA.fin, p.line); c.restore();
    put(c, -430, y, r + .18 * sin(w - 2.3), 1.05, .8 + .22 * sin(w - 1)); F(c, BEA.fluke, p.fin); R(c, BEA.fluke, p.rim, 5); c.restore(); W = swimmer;
    F(c, BEA.dorsal, p.fin); F(c, BEA.body, p.body); inside(c, BEA.body); F(c, BEA.pale, p.pale); for (let i = 0; i < 9; i++) L(c, BEA.scar[i], p.scar, 2.5 + (i % 3)); for (let i = 0; i < 8; i++) { const u = -260 + i * 52, v = -40 + (i * 53) % 110; oval(c, u, v + spine(u), 9, 6, .3, p.scar); } c.restore();
    R(c, BEA.body, p.rim, 10); L(c, BEA.mouth, p.line, 4.5); W = null; oval(c, 340, -20, 24, 17, -.2, p.line); eye(c, 342, -20, 9.5);
    put(c, 212, 76, 2.5 + .12 * sin(w * .6 + .5)); F(c, BEA.fin, p.pec); c.restore();
};

const JEL = { bell: sh("-196,0! -190,-74 -140,-142 -62,-178 0,-186 62,-178 140,-142 190,-74 196,0! 130,30 0,42 -130,30"), shine: sh("-150,-62! -120,-116 -58,-152! -86,-112 -112,-60!") };
ART.enigma = (c, t) => {
    const p = pal(c, "enigma", ({ m, lin, rad }) => ({
        bell: rad(0, -40, 20, 210, m("#FFE3F0", "#FFB6D9", .1), m("#F3B6E2", "#E07ACB", .22), m("#FFD6F2", "#C9A3FF", .62)), edge: m("#FFF0FA", "#E9CBFF", .85), red: m("#D22B4A", "#FF4B63", .85), gon: lin(0, -120, 0, 10, "#FFE36B", "#FFB52E", "#FF7A3A"), ten: lin(0, 0, 0, 420, m("#FFE0F0", "#F3C4FF", .95), m("#F2A9D8", "#B58CFF", .25)), shine: "rgba(255,255,255,.4)"
    }));
    const w = t * 1.5, s = sin(w), k = 1 + .08 * s; c.translate(-10 + 16 * sin(t * .3), -40 - 16 * sin(w - .7)); c.rotate(.2 + .05 * sin(t * .5));
    c.lineWidth = 3.4; c.strokeStyle = p.ten; c.lineCap = "butt"; if (!Q) c.strokeStyle = p.edge;
    for (let g = 0; g < 2; g++) {   // tentacles behind, then in front of, the bell
        c.beginPath(); for (let i = g; i < 18; i += 2) { const u = i / 17 * 2 - 1; thread(c, u * 188 * k, 10 + (g ? 24 : -8) * (1 - u * u), PI / 2 - u * (1.5 - .16 * s), 360 + (i % 5) * 26, u * .95, .5, 4.6, w * .8 + i * .9); } c.stroke();
        if (!g) {
            glow(c, "#FF8FD0", 0, -70, 330, .16 + .22 * D);
            put(c, 0, 0, 0, k, 2 - k);
            c.lineWidth = 8; c.strokeStyle = p.red; c.beginPath(); for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; c.moveTo(u * 26, -172 + 5 * u * u); c.quadraticCurveTo(u * 176, -138, u * 188, 6 + 28 * (1 - u * u)); } c.stroke();
            for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5; oval(c, u * 112, -74 + 12 * u * u, 15, 46, -u * .3, p.gon); }
            glow(c, "#FFB52E", 0, -76, 180, .3 + .3 * D); F(c, JEL.bell, p.bell); L(c, JEL.bell, p.edge, 5); F(c, JEL.shine, p.shine);
            c.fillStyle = p.red; c.beginPath(); for (let i = 0; i < 18; i++) { const u = i / 17 * 2 - 1, y = 4 + 32 * (1 - u * u); c.moveTo(u * 190 + 6, y); c.arc(u * 190, y, 6, 0, 7); } c.fill(); c.restore(); c.lineWidth = 3.4; c.strokeStyle = Q ? p.ten : p.edge;
        }
    }
    for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; glow(c, "#FFB0E6", u * 188 * k, 8 + 30 * (1 - u * u), 26, .4 + .35 * D); }
};

const ATO = { bell: sh("-196,24! -184,-50 -120,-112 0,-130 120,-112 184,-50 196,24! 176,50 158,34! 138,66 112,46! 90,76 62,54! 36,82 6,56! -24,82 -54,54! -82,76 -108,48! -134,68 -156,36! -174,52"), dome: sh("-164,-38 -146,-72 -84,-104 0,-114 84,-104 146,-72 164,-38 140,-12 70,6 0,10 -70,6 -140,-12") };
// a red bell looks black down here; when something bites, a ring of blue light runs around it
ART.crownjelly = (c, t) => {
    const p = pal(c, "crownjelly", ({ m, rad, lin }) => ({ rim: lin(0, -130, 0, 80, m("#C22C36", "#A8233A"), m("#8E1B28", "#6E1226"), m("#F0705E", "#DE4E62")), dome: rad(-40, -80, 6, 230, m("#F2685A", "#E2566A"), m("#A8202C", "#8A1A30"), m("#5E0F1A", "#470A1A")), edge: m("#FFB3A2", "#FF9AA2", .85), groove: m("#FFA08E", "#FF8A96", .4), t: lin(0, 30, 0, 330, m("#F0887C", "#E86A7C", .95), m("#F0887C", "#C94E72", .15)), shine: "rgba(255,225,225,.3)" }));
    const w = t * 1.6, s = sin(w), k = 1 + .09 * s; c.scale(1.5, 1.5); c.translate(10, -74 - 12 * sin(w - .8)); c.rotate(.16 + .12 * sin(t * .35)); c.strokeStyle = Q ? p.t : p.edge; c.lineWidth = 5.5; c.lineCap = "butt";
    c.beginPath(); for (let i = 0; i < 13; i++) { const u = i / 12 * 2 - 1; thread(c, u * 176 * k, 46 - 20 * u * u, PI / 2 - u * (.95 - .22 * s), 190 + (i % 4) * 16, u * .75, .55, 4, w + i * .8); } c.stroke();
    c.lineWidth = 8; c.beginPath(); thread(c, -70, 50, 1.9, 330, .7, .5, 5, w * .8); c.stroke(); // one tentacle is always longer
    c.lineCap = "round"; put(c, 0, 0, 0, k, 2 - k); F(c, ATO.bell, p.rim); L(c, ATO.bell, p.edge, 4); F(c, ATO.dome, p.dome); L(c, ATO.dome, p.groove, 5);
    c.beginPath(); for (let i = 0; i < 11; i++) { const u = i / 5 - 1; c.moveTo(u * 150, 4 - 30 * u * u); c.lineTo(u * 168, 46 - 26 * u * u); } c.stroke(); oval(c, -62, -82, 46, 15, -.36, p.shine);
    for (let i = 0; i < 13; i++) { const a = i / 12 * PI, q = clamp(sin(t * 2.6 - i * .55), 0, 1); glow(c, "#4FB8FF", -186 * cos(a), 16 + 40 * sin(a), 56, .16 + (.3 + .5 * D) * q); } c.restore();
};

const CAS = { mantle: sh("70,40 104,-20 96,-86 48,-136 -10,-160 -70,-214 -160,-248 -254,-230 -312,-162 -304,-78 -232,-10 -140,38 -40,70"), };
ART.casper = (c, t) => {
    const p = pal(c, "casper", ({ m, lin, rad, rim }) => ({
        skin: rad(-150, -170, 10, 330, m("#FFFFFF", "#FDFDFF"), m("#F1EFF8", "#D9DDF2"), m("#C9C6DE", "#9FA9CE")), arm: lin(0, 0, 0, 190, m("#F6F4FB", "#E3E6F6"), m("#CBC8E0", "#A4AED2")), far: m("#ABA9C6", "#6F7BA4"), cup: m("#B6A9CC", "#8088B4", .8), inner: rad(-190, -140, 4, 90, m("#E3BFD0", "#C3A9CF", .6), m("#E3BFD0", "#C3A9CF", 0)), line: m("#8F8AAE", "#616C98", .5), rim: rim(-250, 30)
    }));
    const w = t * .9, b = 1 + .035 * sin(w * 1.4); ground(c, 190, false); c.translate(0, 36);
    // arms rest on the rock and curl at the tips: left ones to the left, right ones to the right
    for (let i = 0; i < 4; i++) { const l = i < 2, q = i % 2; limb(c, l ? -60 + q * 40 : 40 + q * 40, 70, l ? 2.95 - q * .3 : .1 + q * .28, 300 - q * 40, 52, 5, (l ? 1 : -1) * (1.1 + q), .5, 4, w + i * 1.6, p.far); }
    put(c, 0, 0, 0, b, b); F(c, CAS.mantle, p.skin); F(c, CAS.mantle, p.inner); R(c, CAS.mantle, p.rim, 12); c.restore();
    for (let i = 0; i < 4; i++) {
        const l = i < 2, q = i % 2; limb(c, l ? -58 + q * 44 : 58 + q * 40, 62, l ? 2.62 - q * .5 : .5 - q * .28, 372 - q * 60, 70, 5, (l ? 1 : -1) * (1.5 + q * 1.5), .55, 4.4, w + 1 + i * 1.3, p.arm);
        c.fillStyle = p.cup; c.beginPath(); for (let k = 3; k < NA; k++) { const h = l ? .26 : .74, u = lx[k] * h + rx[k] * (1 - h), v = ly[k] * h + ry[k] * (1 - h), r = 6.8 - k * .4; c.moveTo(u + r, v); c.arc(u, v, r, 0, 7); } c.fill();
    }
    oval(c, 34, 40, 104, 54, .08, p.arm);
    oval(c, 42, -44, 34, 31, 0, p.line); eye(c, 44, -46, 23, null, "#15141F"); oval(c, 104, -36, 11, 20, .1, "#15141F");
};

const TRI = {
    body: sh("372,-168! 340,-204 280,-222 180,-224 40,-214 -120,-198 -280,-176 -392,-162! -392,-130! -260,-118 -100,-112 60,-114 200,-122 300,-134 358,-148!"),
    dorsal: sh("60,-208! 30,-290 -14,-318! -10,-270 -40,-202!"), anal: sh("-90,-118! -120,-70 -170,-56! -164,-90 -180,-120!"),
    tail: sh("14,-18! -30,-54 -92,-78! -70,-8! -96,72! -40,40 14,18!"), bars: ["200,-222 190,-170 200,-124", "60,-214 48,-160 58,-114", "-80,-202 -92,-154 -80,-112", "-210,-186 -220,-150 -208,-118", "-320,-170 -328,-146 -318,-124"].map((s) => sh(s, true))
};
ART.tripod = (c, t) => {
    const p = pal(c, "tripod", ({ m, lin, rim }) => ({
        body: lin(0, -226, 0, -110, m("#A79A86", "#8E8C93"), m("#7C7060", "#5F606B"), m("#C9BEA8", "#A6A8B4")), bar: m("#4A4238", "#343845", .45), fin: m("#B9AE9A", "#8B92A3", .6), ray: m("#D9CFBA", "#B9C2D2"), rayFar: m("#8D8574", "#697284"), line: m("#3E372E", "#262B36", .7), rim: rim(-226, -140), ring: m("#E8E2CC", "#B9C6C9")
    }));
    const w = t * .8, s = sin(w) * 7; c.scale(.86, .86); c.translate(10, 40); ground(c, 296, true);
    c.lineWidth = 9; c.strokeStyle = p.rayFar; c.beginPath(); c.moveTo(140, -130 + s); c.quadraticCurveTo(250, 60, 316, 292); c.stroke(); // the far front leg
    c.lineWidth = 3.6; c.beginPath(); for (let i = 0; i < 6; i++) thread(c, 190, -196 + s, -1.0 - i * .17, 300 - i * 14, .7, .22, 3, w * 1.4 + i * .5 + 1); c.stroke();
    c.lineWidth = 11; c.strokeStyle = p.ray; c.beginPath(); c.moveTo(-400, -110 + s); c.quadraticCurveTo(-440, 80, -470, 312); c.stroke();
    c.translate(0, s); put(c, -392, -146, .04 * sin(w * 2)); F(c, TRI.tail, p.fin); c.restore(); F(c, TRI.dorsal, p.fin); F(c, TRI.anal, p.fin); F(c, TRI.body, p.body); inside(c, TRI.body); for (const b of TRI.bars) L(c, b, p.bar, 30); c.restore(); R(c, TRI.body, p.rim, 8);
    c.strokeStyle = p.line; c.lineWidth = 5; c.beginPath(); c.moveTo(366, -158); c.quadraticCurveTo(330, -152, 292, -160); c.moveTo(232, -210); c.quadraticCurveTo(214, -168, 234, -132); c.stroke(); eye(c, 318, -184, 11, p.ring);
    c.strokeStyle = p.ray; c.lineWidth = 11; c.beginPath(); c.moveTo(130, -122); c.quadraticCurveTo(190, 80, 214, 318 - s); c.stroke();
    c.lineWidth = 4.2; c.beginPath(); for (let i = 0; i < 7; i++) thread(c, 176, -170, -.72 - i * .19, 340 - i * 12, .75, .25, 3, w * 1.4 + i * .5); c.stroke();
    c.fillStyle = p.ray; dot(c, 214, 316 - s, 8, p.ray);
};

const PIG = { body: sh("338,40 326,-30 268,-96 160,-140 20,-156 -120,-148 -240,-114 -322,-50 -346,24 -306,86 -262,116 -214,96 -164,124 -114,102 -62,130 -12,106 40,130 90,104 142,126 192,98 244,110 306,88"), gut: sh("240,20 160,-40 40,-60 -90,-50 -200,-10 -230,30 -150,60 -20,50 100,66 200,60") };
ART.seapig = (c, t) => {
    const p = pal(c, "seapig", ({ m, lin, rad, rim }) => ({
        body: rad(40, -90, 10, 380, m("#FFE4DC", "#FFD9D6"), m("#F5B3AC", "#E79FA6"), m("#C97B80", "#94596F")), gut: m("#B0525C", "#8E3E54", .32), leg: lin(0, 90, 0, 260, m("#F0A7A2", "#D88B98"), m("#FFDAD2", "#F3BFC3")), far: m("#B97378", "#754A60"), whip: m("#FFC9C0", "#EFAFB6"), fleck: m("#FFF3EC", "#FFE9E6", .4), line: m("#A85A62", "#6E3B52", .5), rim: rim(-146, 30)
    }));
    const w = t * 1.3; ground(c, 236, true); c.translate(0, 6 + 4 * sin(w * 2));
    const step = (i, o) => sin(w + i * 1.25 + o);
    for (let i = 0; i < 5; i++) { const s = step(i, 2); limb(c, -220 + i * 108, 84, PI / 2 - .14 * s, 146 - Math.max(0, s) * 14, 44, 32, -.2 * s, 0, 1, 0, p.far); }
    for (let i = 0; i < 2; i++) limb(c, 110 - i * 260, -122, -1.2 - i * .7, 250, 26, 7, i ? .9 : -.7, .3, 3, w + i + 2, p.far);
    for (let i = 0; i < 6; i++) { const s = step(i, 0); limb(c, -262 + i * 101, 84, PI / 2 + .16 * s, 162 - Math.max(0, -s) * 16, 62, 36, .22 * s, 0, 1, 0, p.leg); dot(c, tx, ty, 21, p.leg); }
    F(c, PIG.body, p.body); F(c, PIG.gut, p.gut); c.fillStyle = p.fleck; c.beginPath(); for (let i = 0; i < 22; i++) { const u = -270 + (i * 113) % 550, v = -104 + (i * 47) % 200, r = 4 + (i * 3) % 6; if (u * u / 78000 + v * v / 15000 > .95) continue; c.moveTo(u + r, v); c.arc(u, v, r, 0, 7); } c.fill(); R(c, PIG.body, p.rim, 14);
    for (let i = 0; i < 2; i++) limb(c, 160 - i * 270, -124, -1.0 - i * .8, 290, 32, 8, i ? 1 : -.8, .3, 3, w + i, p.whip);
    for (let i = 0; i < 6; i++) { limb(c, 296 - (i % 2) * 14, 42 + i * 12, .7 + i * .12, 120, 20, 12, .8, .3, 3, w * 1.6 + i * 1.1, p.whip); dot(c, tx, ty, 13, p.whip); }
};

/* ---------- the trenches: only what has been seen or caught that deep ---------- */
const BIG = { fin: sh("40,0! -20,-84 -110,-150 -206,-156 -262,-96 -266,-30 -220,14 -120,20!"), body: sh("90,0 60,-34 -20,-44 -120,-34 -230,-6 -120,34 -20,44 60,34") };
ART.bigfin = (c, t) => {
    const p = pal(c, "bigfin", ({ m, lin, rim }) => ({
        body: lin(0, -44, 0, 44, m("#FFE0D0", "#F6DCD4"), m("#C98F86", "#A77D86")), fin: lin(40, 0, -260, -80, m("#D9A79C", "#B98E95", .95), m("#F3D3C6", "#D9C0C8", .5)), far: m("#A9807C", "#75606E", .7), arm: m("#E9BFB0", "#CFAFB2"), thread: lin(0, -200, 0, 620, m("#F3D3C6", "#DDC6CC", .95), m("#F3D3C6", "#DDC6CC", .55), m("#F3D3C6", "#DDC6CC", .1)), line: m("#7E5450", "#4E3B48", .5), rim: rim(-150, 20)
    }));
    const w = t * 1.05, f = sin(w); c.scale(.74, .74); c.translate(-10, 52 + 10 * sin(w - .8));
    // each arm goes straight out to an elbow, then hangs as a thread many times longer than the body
    for (let g = 0; g < 2; g++) {
        c.strokeStyle = g ? p.arm : p.far; c.lineWidth = 9; c.beginPath();
        for (let i = 0; i < 5; i++) { const u = i / 4 * 2 - 1, ex = 100 + u * 330 + (g ? 0 : 36), ey = -196 - 50 * (1 - u * u) + 9 * sin(w + i + g) + (g ? 26 : 0); c.moveTo(84, -316); c.quadraticCurveTo(90 + u * 160, -300 + 20 * u * u, ex, ey); } c.stroke();
        c.strokeStyle = p.thread; c.lineWidth = g ? 4.6 : 3; c.beginPath();
        for (let i = 0; i < 5; i++) { const u = i / 4 * 2 - 1, ex = 100 + u * 330 + (g ? 0 : 36), ey = -196 - 50 * (1 - u * u) + 9 * sin(w + i + g) + (g ? 26 : 0); thread(c, ex, ey, PI / 2 - u * .16, 700 - (i * 53 + g * 90) % 170, u * .12 + .06, .2, 5, w * .9 + i * .8 + g * 2); } c.stroke();
    }
    put(c, 30, -348, .5 + .04 * sin(w)); put(c, -40, -8, 0, 1, 1 + .26 * f); F(c, BIG.fin, p.fin); L(c, BIG.fin, p.line, 2); R(c, BIG.fin, p.rim, 7); c.restore(); put(c, -40, 8, 0, 1, -.72 + .24 * f); F(c, BIG.fin, p.fin); c.restore();
    F(c, BIG.body, p.body); R(c, BIG.body, p.rim, 8); dot(c, 44, 2, 17, p.line); eye(c, 45, 1, 13, null, "#1A1218"); c.restore();
};

const DUM = {
    mantle: sh("0,-262 96,-242 168,-178 188,-84 160,10 110,60 0,82 -110,60 -160,10 -188,-84 -168,-178 -96,-242"),
    ear: sh("-30,64 -24,-30 24,-110 104,-168 188,-168 226,-104 206,-24 146,36 60,74")
};
ART.dumbo = (c, t) => {
    const p = pal(c, "dumbo", ({ m, lin, rad, rim }) => ({
        skin: rad(60, -160, 20, 330, m("#FFE7CF", "#FFE2CF"), m("#F6B48E", "#EBA88E"), m("#CC7A66", "#A9626A")), web: lin(0, 20, 0, 330, m("#E39A7C", "#C97F78"), m("#C46E5E", "#96505E"), m("#F3B597", "#DB9A8F")), inn: lin(0, 60, 0, 330, m("#6B2F33", "#47202F"), m("#9A4C48", "#6B3240")), rib: m("#FFD3B8", "#F0B9A6", .55), ear: lin(-10, 0, 210, -20, m("#E39A7C", "#C97F78"), m("#FFD9BF", "#F5C6B4")), earF: m("#B9685A", "#87485A"),
        ring: m("#FFF0DE", "#FFE6DA"), rim: rim(-262, 30), line: m("#8E463F", "#5A2C3A", .5)
    }));
    const w = t * 1.35, s = sin(w), f = sin(w * 1.0 - .5), o = .84 - .2 * s, r = 330 + 30 * s; c.translate(-10, -20 - 20 * sin(w - .9)); c.rotate(.16 + .05 * sin(t * .4));
    put(c, -140, -140, .1 - f * .42, -.92, .92); F(c, DUM.ear, p.earF); R(c, DUM.ear, p.rim, 6); c.restore();
    // the skirt of webbed arms, turned to hang below the head
    c.save(); c.translate(0, 10); c.rotate(PI / 2); rimOf(0, r, o, t); cloak(c, 0, 90, 44, 1.03); c.fillStyle = p.innR || p.inn; c.fill();
    cloak(c, -30, 128, -110, .98); c.restore(); c.fillStyle = p.web; c.fill();
    c.save(); c.translate(0, 10); c.rotate(PI / 2); c.strokeStyle = p.rib; c.lineWidth = 12; c.beginPath(); for (let i = 0; i <= VN; i++) { const q = i / VN * 2 - 1; c.moveTo(60, q * 104); c.quadraticCurveTo(vx[i] * .56, vy[i] * .66, vx[i], vy[i]); } c.stroke();
    for (let i = 0; i <= VN; i++) limb(c, vx[i], vy[i], (i / VN * 2 - 1) * o * 1.1, 74, 14, 4, (i / VN * 2 - 1) * 1.6, .3, 3, w + i, p.earT || p.rib); c.restore();
    F(c, DUM.mantle, p.skin); R(c, DUM.mantle, p.rim, 13);
    put(c, 132, -140, -.06 + f * .46, 1.06, 1.06); F(c, DUM.ear, p.ear); R(c, DUM.ear, p.rim, 7); c.restore();
    oval(c, 106, -6, 34, 41, -.1, p.line); oval(c, 108, -8, 28, 35, -.1, p.ring); oval(c, 110, -8, 22, 28, -.1, "#1B1016"); dot(c, 117, -19, 6.5, "rgba(255,255,255,.9)"); oval(c, -132, -2, 16, 34, .12, p.line); oval(c, -135, -3, 11, 27, .12, "#1B1016");
};

const PRA = {
    shell: sh("470,-128! 380,-120 330,-134 220,-158 100,-160 10,-138! -14,-60 0,24 30,56! 140,64 250,40 320,-4 352,-52! 372,-92!"),
    tail: ["22,-142! -60,-148 -104,-132! -120,-40 -96,34! -40,56 20,48! -4,-40", "-84,-142! -160,-128 -200,-100! -206,-20 -172,50! -120,56 -76,42! -106,-40", "-180,-112! -248,-82 -278,-44! -262,24 -214,76! -178,70 -148,52! -186,-20", "-262,-66! -312,-24 -330,16! -300,70 -250,98! -226,84 -200,64! -240,8", "-322,-4! -360,40 -370,74! -334,104 -290,110! -272,92 -258,74! -298,40"].map((s) => sh(s)),
    fan: sh("0,-16! -50,-34 -112,-30 -150,-4! -110,14 -50,20 0,14!")
};
ART.prawn = (c, t) => {
    const p = pal(c, "prawn", ({ m, lin, rim }) => ({
        shell: lin(0, -160, 0, 64, m("#FF7A4E", "#FF6A4A"), m("#E23A26", "#D42F2A"), m("#A81F1C", "#7E1522")), seg: lin(0, -150, 0, 110, m("#FF7A4E", "#FF6A4A"), m("#D93424", "#C42A28"), m("#96191A", "#6B111E")), far: m("#8E1A1A", "#5E0F1B"), leg: m("#F06A45", "#E04E3E"), ant: m("#FFA583", "#FF8A72", .85), line: m("#7A1215", "#450A14", .6), rim: rim(-160, -70)
    }));
    const w = t * 1.5; c.translate(-10, 20 + 8 * sin(w)); c.rotate(-.05 + .03 * sin(w - .6));
    c.strokeStyle = p.ant; c.lineWidth = 4; const a = 26 * sin(w * .8), b = 26 * sin(w * .8 + 1.3); c.beginPath(); c.moveTo(360, -96); c.bezierCurveTo(500, -230, 330, -390 + a * .4, 60, -330 + b * .6); c.quadraticCurveTo(-160, -282 + b, -440, -330 + a); c.moveTo(364, -90); c.bezierCurveTo(560, -170, 470, -330 + b * .4, 200, -300 + a * .6); c.quadraticCurveTo(-20, -262 + a, -300, -236 + b); c.stroke();
    c.lineWidth = 3.4; c.beginPath(); thread(c, 366, -80, -.1, 190, .5, .3, 3, w); thread(c, 366, -78, .2, 170, .6, .3, 3, w + 1); c.stroke();
    const swimlet = (o, col) => { for (let i = 0; i < 5; i++) { const s = sin(t * 5.2 - i * .85 + o); limb(c, -20 - i * 60, 32 + i * i * 4.4, 1.9 + .55 * s, 104 - i * 9, 26, 10, .5 * s, 0, 1, 0, col); } };
    swimlet(.7, p.far); c.strokeStyle = p.far; c.lineWidth = 9; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(80 + i * 46, 40 - i * 6); c.quadraticCurveTo(130 + i * 50, 96, 90 + i * 48 + 8 * sin(w + i), 168 - i * 9); } c.stroke();
    put(c, -346, 82, -.55 + .06 * sin(w * 2)); F(c, PRA.fan, p.far); c.rotate(-.42); F(c, PRA.fan, p.leg); R(c, PRA.fan, p.rim, 4); c.rotate(.7); F(c, PRA.fan, p.leg); c.restore();
    for (let i = 4; i >= 0; i--) { F(c, PRA.tail[i], p.seg); L(c, PRA.tail[i], p.line, 3.5); R(c, PRA.tail[i], p.rim, 6); }
    swimlet(0, p.leg);
    c.strokeStyle = p.leg; c.lineWidth = 11; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(60 + i * 48, 46 - i * 6); c.quadraticCurveTo(120 + i * 52, 104, 66 + i * 50 + 9 * sin(w + i + 2), 192 - i * 10); } c.stroke();
    F(c, PRA.shell, p.shell); c.strokeStyle = p.line; c.lineWidth = 5; c.beginPath(); c.moveTo(286, -112); c.quadraticCurveTo(200, -92, 120, -100); c.moveTo(230, 30); c.quadraticCurveTo(160, 10, 60, 24); c.stroke(); R(c, PRA.shell, p.rim, 10);
    dot(c, 352, -92, 20, p.leg); eye(c, 356, -95, 16, null, "#120608");
};

const SNA = {
    body: sh("452,14 436,-46 384,-96 300,-126 190,-138 60,-124 -70,-90 -210,-54 -340,-26 -490,-4! -490,8! -340,30 -210,60 -80,98 50,132 180,150 300,142 400,108 444,62"),
    pec: sh("40,-30 20,-50 -30,-66 -100,-58 -160,-22 -178,30 -150,78! -128,66 -118,92! -92,78 -76,100! -52,82 -30,96! -8,70 30,40"),
    liver: sh("250,10 210,-40 130,-52 60,-30 40,20 80,66 170,80 230,56"), gut: sh("90,40 40,10 -40,14 -80,40 -40,70 40,76")
};
ART.snailfish = (c, t) => {
    const p = pal(c, "snailfish", ({ m, lin, rad, rim }) => ({
        body: lin(0, -138, 0, 150, m("#FFF6F4", "#FFF1F0"), m("#F6D2D2", "#EFC9D0"), m("#D79FA8", "#A97C93")), veil: lin(60, 0, -500, 0, m("#FFE9EA", "#F7D9E2", .3), m("#FFF1F2", "#FFE6EE", .62)), liver: rad(150, 10, 6, 120, m("#FFB37E", "#FFA878", .85), m("#F08A6C", "#D9786C", .5), m("#F08A6C", "#D9786C", 0)), gut: m("#C56A76", "#A2576E", .35),
        pec: lin(40, 0, -170, 40, m("#F9DEDD", "#EFCDD4"), m("#FFF7F6", "#FFEFF2", .6)), ray: m("#D08F9A", "#B07A92", .4), line: m("#A5606E", "#7A4C66", .55), rib: m("#E0A7AE", "#C08FA3", .4), rim: rim(-138, 40)
    }));
    const w = t * 1.7; c.translate(0, 8 * sin(w * .6)); c.rotate(.02 * sin(w - 1)); swim(180, 84, 4.2, w * 1.35);
    // the fin that runs down the back and belly, a ribbon with its own fast ripple
    c.fillStyle = p.veil; for (let g = -1; g < 2; g += 2) { c.beginPath(); for (let i = 0; i <= 18; i++) { const x = 60 - i * 31, k = i / 18; c[i ? "lineTo" : "moveTo"](x, spine(x)); } for (let i = 18; i >= 0; i--) { const x = 60 - i * 31 - 10, k = i / 18, h = 58 * sin(PI * Math.min(1, k * 1.1)) + 14 * k; c.lineTo(x, g * Math.min(1, .5 + k * 4) * (118 * (1 - k) * (1 - k * .3) + 8 + h + 9 * sin(w * 4 - i * .9 + g)) + spine(x)); } c.closePath(); c.fill(); }
    W = null; put(c, 196, 74, -.35 + .2 * sin(w * 1.5 + 1), .8, .8); F(c, SNA.pec, p.pec); c.restore(); W = swimmer;
    F(c, SNA.body, p.body); F(c, SNA.liver, p.liver); F(c, SNA.gut, p.gut);
    c.strokeStyle = p.rib; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 12; i++) { const x = 10 - i * 36, h = 62 * (1 - i / 14), y = spine(x); c.moveTo(x + 14, y - h); c.quadraticCurveTo(x - 10, y, x + 14, y + h); } c.stroke();
    R(c, SNA.body, p.rim, 13); W = null;
    put(c, 214, 66, .1 + .26 * sin(w * 1.5)); F(c, SNA.pec, p.pec); c.strokeStyle = p.ray; c.lineWidth = 3.5; c.beginPath(); for (let i = 0; i < 8; i++) { const a = 2.05 + i * .19; c.moveTo(6 + cos(a) * 30, 8 + sin(a) * 26); c.lineTo(6 + cos(a) * (120 + 30 * sin(i * .45)), 8 + sin(a) * 92); } c.stroke(); c.restore();
    c.strokeStyle = p.line; c.lineWidth = 5; c.beginPath(); c.moveTo(442, 52); c.quadraticCurveTo(392, 62, 350, 44); c.stroke(); dot(c, 424, -12, 6, p.line); dot(c, 398, 86, 5, p.line); dot(c, 366, 94, 5, p.line); dot(c, 430, 12, 4, p.line);
    dot(c, 356, -40, 17, p.rib); eye(c, 357, -40, 12, null, "#1A1420");
};

// an amphipod: overlapping plates along an arched back, feelers, swimming legs that never stop
const AP = Array.from({ length: 11 }, (_, i) => { const s = i / 10, a = -.34 + s * 1.9; return { x: 230 - s * 560 + 40 * sin(s * 3), y: -70 - 104 * sin(s * 2.6 + .2) + 150 * s * s, a: -s * .95 + .16, h: 132 * (1 - s * .62), w: 78 - s * 22 }; });
const PLATE = sh("-34,-50! 6,-62 44,-48! 56,0 44,54! 4,70 -36,54! -22,0"), HEAD = sh("-40,-56! 10,-66 62,-44 88,0 74,40 30,60 -36,54! -20,0");
function amph(c, t, p, big) {
    const w = t * 6;
    c.strokeStyle = p.far; c.lineWidth = 12; c.beginPath(); for (let i = 0; i < 4; i++) { const q = AP[3 + i], s = sin(t * 1.3 + i); c.moveTo(q.x, q.y + 40); c.quadraticCurveTo(q.x - 80, q.y + 110 + s * 6, q.x - 40 - i * 22, q.y + 196 - i * 16 + s * 10); } c.stroke();
    c.strokeStyle = p.leg; c.lineWidth = 8; c.beginPath(); thread(c, 296, -96, -.5, 250, .7, .3, 3, t * 1.4); thread(c, 292, -78, .1, 200, .5, .3, 3, t * 1.4 + 1.2); c.stroke();
    for (let i = 0; i < 4; i++) { const q = AP[7 + (i >> 1)], s = sin(w - i * .8); limb(c, q.x - i * 14, q.y + 34, 1.75 + .5 * s, 96, 20, 6, .6 * s, 0, 1, 0, p.leg); }
    const e = AP[10]; for (let i = 0; i < 3; i++) limb(c, e.x - 10, e.y + 6, 2.7 - i * .34 + .06 * sin(t * 2 + i), 128 - i * 16, 24, 6, -.3, 0, 1, 0, i ? p.leg : p.far);
    for (let i = 10; i >= 1; i--) { const q = AP[i]; put(c, q.x, q.y, q.a, q.w / 78 * (1.16 + Math.max(0, i - 5) * .1), q.h / 112); F(c, PLATE, p.shell); L(c, PLATE, p.line, 4); if (big) R(c, PLATE, p.rim, 9); c.restore(); }
    for (let i = 1; i < 6; i++) { const q = AP[i]; oval(c, q.x + 4, q.y + 62 - i * 4, 30, 44, q.a + .2, p.coxa); }
    put(c, AP[0].x + 6, AP[0].y + 4, .24, 1.06, 1.06); F(c, HEAD, p.shell); if (big) R(c, HEAD, p.rim, 9); L(c, HEAD, p.line, 3); oval(c, 38, -12, 11, 20, .2, p.eye); c.restore();
    c.strokeStyle = p.leg; c.lineWidth = 13; c.beginPath(); for (let i = 0; i < 3; i++) { const q = AP[2 + i * 2], s = sin(t * 1.3 + i + 2); c.moveTo(q.x, q.y + 70); c.quadraticCurveTo(q.x - 90, q.y + 120 + s * 8, q.x - 30 - i * 26, q.y + 232 - i * 28 + s * 10); } for (let i = 0; i < 2; i++) { c.moveTo(214 - i * 40, -8); c.quadraticCurveTo(268 - i * 30, 46, 226 - i * 34, 92 + 6 * sin(t * 2 + i)); } c.stroke();
}
const shellPal = (id) => (c) => pal(c, id, ({ m, lin, rim }) => { const a = id === "supergiant"; return { shell: lin(-30, -60, 20, 66, a ? m("#FFFFFF", "#FFFFFF") : m("#FFE9C9", "#FFE2C0"), a ? m("#EDEBE2", "#DDE3EC") : m("#F0BE8C", "#E0A878"), a ? m("#B9B6A8", "#8C99B0") : m("#B27E58", "#8A6052")), coxa: a ? m("#DCD8CA", "#B9C3D4") : m("#DDA878", "#C08C6A"), leg: a ? m("#EDEBE2", "#D3DBE8") : m("#F0C79C", "#DDB08A"), far: a ? m("#A9A698", "#6F7C94") : m("#A9784F", "#7A5648"), line: a ? m("#8E8A78", "#5C6A84", .5) : m("#8A5A38", "#5A3C38", .5), eye: a ? "#3A2A34" : "#3A1E1A", rim: rim(-66, 30) }; });
const whitePal = shellPal("supergiant"), sandPal = shellPal("amphipods");
ART.supergiant = (c, t) => { const p = whitePal(c); c.translate(16, 30 + 10 * sin(t * 1.2)); c.rotate(-.06 + .05 * sin(t * .9)); amph(c, t, p, true); };
const SWARM = [[-230, -150, .3, 1.7], [170, -190, .26, .4], [-60, 40, .5, 0], [280, 70, .36, 2.2], [-330, 130, .34, 3.1], [90, 220, .28, 4.4]];
ART.amphipods = (c, t) => { const p = sandPal(c); for (const s of SWARM) { put(c, s[0] + 30 * sin(t * .7 + s[3] * 2), s[1] + 22 * sin(t * .9 + s[3]), .2 * sin(t * .8 + s[3]), s[2] * 1.12, s[2] * 1.12); amph(c, t + s[3], p, false); c.restore(); } };

const TUB = Array.from({ length: 17 }, (_, i) => { const k = (i * 7) % 17, u = (k / 16 * 2 - 1); return [u * 250 + ((i * 31) % 40) - 20, 250 + ((i * 13) % 34), -PI / 2 + u * .42 + (((i * 5) % 7) - 3) * .035, 350 + ((i * 97) % 190) - Math.abs(u) * 130, 15 + (i % 3) * 3]; }).sort((a, b) => a[1] - b[1]);
const CLAM = sh("-60,20! -56,-14 -20,-38 24,-36 60,-10 62,20! 20,38 -26,36");
ART.tubeworms = (c, t) => {
    const p = pal(c, "tubeworms", ({ m, lin, rim }) => ({
        tube: lin(0, -200, 0, 270, m("#F4EFE2", "#E9ECEF"), m("#C9C4B6", "#A9B4C0"), m("#8A8678", "#525E6C")), back: lin(0, -200, 0, 270, m("#9C988A", "#75808C"), m("#6B685E", "#3A4450")), red: m("#E8323A", "#F0394A"), deep: m("#9E1626", "#8E142C"), tip: m("#FF8A80", "#FF8F92"), clam: lin(0, -38, 0, 38, m("#FFFFFF", "#F6F8FB"), m("#C6C2B4", "#8F9BAA")), line: m("#6E6A5C", "#46515E", .5), rim: rim(-40, 10)
    }));
    ground(c, 246, true); c.translate(0, 14);
    for (let i = 0; i < 17; i++) {
        const b = TUB[i], back = i < 6, a = .16 * sin(t * .8 + b[0] * .008), h = .5 + .5 * sin(t * .6 + i * 2.1), open = .72 + .28 * h; limb(c, b[0], b[1], b[2], b[3], b[4] + 5, b[4], a, .05, 2, t + i, back ? p.back : p.tube);
        const q = b[2] + a; put(c, tx, ty, q, back ? .84 : 1, back ? .84 : 1); c.fillStyle = back ? p.deep : p.red; c.beginPath(); c.moveTo(-4, -8); c.bezierCurveTo(20, -30 * open, 70, -34 * open, 96, 0); c.bezierCurveTo(70, 34 * open, 20, 30 * open, -4, 8); c.fill();
        if (Q || !back) { c.strokeStyle = back ? p.red : p.tip; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 5; k++) { const x = 14 + k * 14, y = (24 - Math.abs(k - 2) * 4) * open; c.moveTo(x, 0); c.lineTo(x + 12, -y); c.moveTo(x, 0); c.lineTo(x + 12, y); } c.moveTo(0, 0); c.lineTo(88, 0); c.stroke(); } c.restore();
    }
    for (let i = 0; i < 5; i++) { put(c, -290 + i * 142 + (i % 2) * 20, 266 + (i % 2) * 22, -.3 + (i * 37 % 7) * .1, .82 + (i % 3) * .12); F(c, CLAM, p.clam); c.strokeStyle = p.line; c.lineWidth = 3; c.beginPath(); c.arc(0, 40, 48, 3.7, 5.7); c.moveTo(-22, 14); c.arc(0, 40, 32, 3.8, 5.6); c.stroke(); R(c, CLAM, p.rim, 5); c.restore(); }
};

const COM = { body: sh("0,-300 80,-284 150,-226 186,-140 184,-40 146,40 80,92 0,108 -80,92 -146,40 -184,-40 -186,-140 -150,-226 -80,-284"), core: sh("0,-150 30,-90 40,-10 26,60 0,84 -26,60 -40,-10 -30,-90"), shine: sh("-128,-190! -96,-240 -40,-268! -70,-226 -98,-170!") };
const RAIN = Array.from({ length: 24 }, (_, i) => `hsl(${i * 15},95%,68%)`);
ART.combjelly = (c, t) => {
    const p = pal(c, "combjelly", ({ m, rad, lin }) => ({ body: rad(20, -110, 30, 250, m("#E9FBFF", "#BFE0FF", .1), m("#CFF0FA", "#8FC0F2", .2), m("#F4FFFF", "#CFE8FF", .62)), edge: m("#F4FFFF", "#D9EEFF", .85), core: lin(0, -150, 0, 84, m("#FFE3DC", "#FFD0D6", .35), m("#FFB9AE", "#F59AAE", .6)), ten: m("#FFE9E2", "#FFD6DC", .9), side: m("#FFD3CC", "#F7B6C4", .45), sheath: m("#FFC9BF", "#F5A9B8", .6) }));
    const w = t * .9; c.translate(60 + 14 * sin(w * .7), 6 + 16 * sin(w)); c.rotate(.24 + .06 * sin(w * .8));
    for (let g = 0; g < 2; g++) { // two long fishing lines with a fringe of side threads
        c.strokeStyle = p.ten; c.lineWidth = 6; c.beginPath(); thread(c, g ? 70 : -70, 30, g ? 1.5 : 1.75, 470, g ? .75 : 1.15, .5, 5, w * 1.3 + g * 1.6); c.stroke();
        let x = g ? 70 : -70, y = 30; c.strokeStyle = p.side; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i < NA; i++) { const s = i / NA, h = (g ? 1.5 : 1.75) + (g ? .75 : 1.15) * s + .5 * s * sin(w * 1.3 + g * 1.6 - 5 * s), st = 470 / NA; for (let k = 0; k < 2; k++) { const u = x + cos(h) * st * k / 2, v = y + sin(h) * st * k / 2; if (i > 1) { c.moveTo(u, v); c.quadraticCurveTo(u - 10, v + 26, u - 30 - 8 * sin(w * 2 + i), v + 58 - i); } } x += cos(h) * st; y += sin(h) * st; } c.stroke();
    }
    glow(c, "#8FC8FF", 0, -100, 330, .1 + .16 * D); oval(c, -70, 0, 13, 44, .3, p.sheath); oval(c, 70, 0, 13, 44, -.3, p.sheath); F(c, COM.core, p.core); F(c, COM.body, p.body); L(c, COM.body, p.edge, 5); F(c, COM.shine, "rgba(255,255,255,.35)");
    // eight rows of beating combs split the light into colors that run down each row
    c.globalCompositeOperation = "lighter"; c.lineWidth = 9;
    for (let r = 0; r < 5; r++) { const u = (r - 2) / 2 * .93; for (let i = 0; i < 15; i++) { const v = i / 14, a = -1.34 + v * 2.36, x = u * 178 * cos(a * .92), y = -98 + 186 * sin(a), h = 15 * (1 - Math.abs(u) * .45); alpha(c, .5 + .5 * sin(t * 3.4 - i * .8 + r)); c.strokeStyle = RAIN[(((i * 2 + r * 3 - t * 9) % 24) + 24) % 24 | 0]; c.beginPath(); c.moveTo(x - h, y); c.lineTo(x + h, y); c.stroke(); } }
    c.globalAlpha = A0; c.globalCompositeOperation = "source-over";
};

// a xenophyophore: one cell, but it builds a frilled ball of mud as wide as a hand. It hardly moves, so it is painted once
// into a picture (per step of darkness) and only leans a little in the current
function frill(c, p, r, seed) {
    for (let k = 0; k < 5; k++) {
        const q = r * (1 - k * .165), y0 = -r * (.12 + k * .17); c.beginPath();
        for (let i = 0; i <= 72; i++) { const a = i / 72 * PI * 2, f = 1 + .11 * sin(a * 9 + seed + k * 1.3) + .06 * sin(a * 5 - seed); c[i ? "lineTo" : "moveTo"](q * f * cos(a), y0 + q * .62 * f * sin(a)); }
        c.closePath(); c.fillStyle = p.f[k]; c.fill(); c.strokeStyle = p.edge; c.lineWidth = 4; c.stroke();
        c.strokeStyle = p.fold; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2 + seed + k * .4, f = .92 + .1 * sin(a * 9 + seed); c.moveTo(q * .45 * cos(a), y0 + q * .28 * sin(a)); c.quadraticCurveTo(q * .7 * cos(a + .1), y0 + q * .44 * sin(a + .1), q * f * cos(a), y0 + q * .6 * f * sin(a)); } c.stroke();
    }
}
ART.xeno = (c, t) => {
    const p = pal(c, "xeno", ({ m, lin }) => {
        const f = [lin(0, -140, 0, 130, m("#B99A6C", "#8F7A6C"), m("#5E4930", "#302A38")), lin(0, -160, 0, 100, m("#D3B484", "#AE9884"), m("#7A5F40", "#473A48")), lin(0, -175, 0, 70, m("#E2C799", "#C6B09A"), m("#967A52", "#635464")), lin(0, -190, 0, 30, m("#F0DAB2", "#DDC8B0"), m("#B09168", "#7C6A74")), lin(0, -205, 0, -20, m("#FBE9C6", "#EFDCC4"), m("#CDB083", "#9C8886"))];
        const s = document.createElement("canvas"); s.width = 760; s.height = 380; const g = s.getContext("2d"), q = { f, edge: m("#FFF1D0", "#FBE9D2", .5), fold: m("#6B5233", "#3A303A", .42) };
        g.lineCap = g.lineJoin = "round"; g.scale(.95, .95); [[-236, 128, 118, 2], [250, 120, 136, 4.4], [6, 134, 214, .6]].forEach((b) => { g.save(); g.translate(400 + b[0], 130 + b[1]); frill(g, q, b[2], b[3]); g.restore(); });
        return { s };
    });
    ground(c, 170, true); c.save(); c.transform(1, 0, .012 * sin(t * .6), 1, 0, 0); c.drawImage(p.s, -400, -130, 800, 400); c.restore();
};

/* ---------- small life in the background: cheap, many, soft ---------- */
const FISH = sh("100,0 60,-24 0,-32 -56,-16! -100,-34! -86,0! -100,34! -56,14 0,30 60,22"), FLANK = sh("92,4 40,12 -20,14 -56,8! -20,24 30,24 70,16");
// a place in a loose school for fish i of n: rows that breathe in and out
const schoolX = (i, t) => -410 + (i * .7549 + .1) % 1 * 820 + 24 * sin(t * .9 + i * 1.7), schoolY = (i, t) => { const x = (i * .7549 + .1) % 1 * 2 - 1; return ((i * .5698 + .3) % 1 * 2 - 1) * 190 * Math.sqrt(Math.max(.1, 1 - x * x)) + 24 * sin(t * .8 + x * 3) + 8 * sin(t * 1.7 + i); };
const HAT = sh("150,-34! 120,-74 60,-96 -10,-84 -60,-40 -100,-22! -166,-66! -150,-14 -166,40! -100,4! -70,30 -40,84 20,110 76,90 112,44 128,14! 116,-8!"), HATL = sh("-96,-14! -40,-34 40,-50 120,-40! 60,-20 0,-10 -50,-2");
const RAT = sh("420,10 390,-50 320,-92 220,-104 120,-84 -40,-44 -240,-14 -490,2! -490,8! -240,26 -40,56 120,84 240,88 340,70 400,42"), RATF = sh("190,-98! 170,-180 140,-196! 120,-150 110,-80!"), RATV = sh("90,-74! -60,-62 -260,-34 -480,-6! -480,16! -260,46 -60,78 60,86!");
const MOON = sh("-200,20! -186,-70 -120,-140 0,-166 120,-140 186,-70 200,20! 150,8 100,26 50,10 0,28 -50,10 -100,26 -150,8");
const SALP = sh("70,0 48,-34 0,-42 -48,-34 -70,0 -48,34 0,42 48,34");
const AMB = {
    "a-school": (c, t) => { const p = pal(c, "a-school", ({ m, lin }) => ({ b: lin(0, -30, 0, 30, m("#3F7F9C", "#3E6A86"), m("#A9D8E0", "#7FA9BF")), f: m("#F4FFFB", "#B9D9E6", .8) })); for (let i = 0; i < 26; i++) { put(c, schoolX(i, t), schoolY(i, t), .1 * sin(t * .8 + i), (.42 + (i % 4) * .05) * (1 - .06 * sin(t * 9 + i * 2)), .42 + (i % 4) * .05); F(c, FISH, p.b); if (Q) F(c, FLANK, p.f); c.restore(); } },
    "a-moon": (c, t) => {
        const p = pal(c, "a-moon", ({ m, rad, lin }) => ({ b: rad(0, 0, 30, 220, m("#FFFFFF", "#CFE6FF", .16), m("#F2FBFF", "#BBD9F7", .3), m("#FFFFFF", "#D9ECFF", .7)), e: m("#FFFFFF", "#DDEEFF", .8), g: m("#FFD9EE", "#E3B8E8", .75), a: m("#FFFFFF", "#CFE3FA", .42), arm: lin(0, 0, 0, 90, m("#FFFFFF", "#CFE3FA", 0), m("#FFFFFF", "#CFE3FA", .5)) }));
        const s = sin(t * 1.7), k = 1 + .1 * s; c.scale(1.9, 1.9); c.translate(0, -30 - 14 * sin(t * 1.7 - .8)); c.rotate(.18 * sin(t * .3)); for (let i = 0; i < 4; i++) limb(c, -54 + i * 36, 4, PI / 2 + (i - 1.5) * .12, 170, 30, 6, (i - 1.5) * .15, .5, 5, t * 1.6 + i, p.arm);
        c.strokeStyle = p.a; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 12; i++) thread(c, (-180 + i * 33) * k, 14, PI / 2 - (i - 5.5) * .05, 90, 0, .4, 4, t * 1.6 + i); c.stroke();
        c.scale(k, 2 - k); F(c, MOON, p.b); L(c, MOON, p.e, 4); c.strokeStyle = p.g; c.lineWidth = 8; c.beginPath(); for (let i = 0; i < 4; i++) { const x = -66 + i * 44, y = -76 + Math.abs(i - 1.5) * 9; c.moveTo(x + 19, y); c.ellipse(x, y, 19, 13, 0, 0, 5.4); } c.stroke();
    },
    "a-krill": (c, t) => {
        const p = pal(c, "a-krill", ({ m }) => ({ b: m("#FFB39A", "#FF9A86", .95), l: m("#FFD2C2", "#FFB9A8", .6), e: "#241014" }));
        c.strokeStyle = p.b; c.lineWidth = 11; c.beginPath(); for (let i = 0; i < 34; i++) { const x = schoolX(i, t * .8) * 1.08, y = schoolY(i, t) * 1.2, d = i % 3 - 1; c.moveTo(x + 20, y - 4 + d * 3); c.quadraticCurveTo(x - 4, y - 12, x - 26, y + 12 + d * 3); } c.stroke();
        if (Q) { c.strokeStyle = p.l; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i < 34; i++) { const x = schoolX(i, t * .8) * 1.08, y = schoolY(i, t) * 1.2, s = 5 * sin(t * 9 + i); c.moveTo(x + 8, y - 4); c.lineTo(x + 2 + s, y + 16); c.moveTo(x - 6, y); c.lineTo(x - 12 + s, y + 18); c.moveTo(x + 22, y - 6); c.lineTo(x + 52, y - 18 + s); } c.stroke(); }
        c.fillStyle = p.e; c.beginPath(); for (let i = 0; i < 34; i++) { const x = schoolX(i, t * .8) * 1.08 + 20, y = schoolY(i, t) * 1.2 - 7 + (i % 3 - 1) * 3; c.moveTo(x + 4, y); c.arc(x, y, 4, 0, 7); } c.fill();
        for (let i = 0; i < 6; i++) glow(c, "#5FB8FF", schoolX(i * 5, t * .8) * 1.08, schoolY(i * 5, t) * 1.2, 34, D * (.4 + .4 * sin(t * 2 + i * 2)));
    },
    "a-salps": (c, t) => { const p = pal(c, "a-salps", ({ m, rad }) => ({ b: rad(-10, -10, 6, 74, m("#FFFFFF", "#CFE9FF", .1), m("#E9FFFF", "#B9DCF9", .3), m("#FFFFFF", "#E3F3FF", .75)), g: m("#FFB84F", "#FFA63E") })); for (let i = 11; i >= 0; i--) { const x = 420 - i * 78, y = 90 * sin(t * .5 - i * .42) + 20 * sin(t * .8 + i * .2), a = -.5 * cos(t * .5 - i * .42) * .9, k = 1 + .08 * sin(t * 3 - i); put(c, x, y, a + PI, k, 2 - k); F(c, SALP, p.b); dot(c, -34, 10, 10, p.g); c.restore(); glow(c, "#9FD8FF", x, y, 70, .28 * D); } },
    "a-lantern": (c, t) => { const p = pal(c, "a-lantern", ({ m, lin }) => ({ b: lin(0, -30, 0, 30, m("#2A4A62", "#1C3348"), m("#5E8FA8", "#3E6480")) })); for (let i = 0; i < 13; i++) { const x = schoolX(i * 3 + 1, t), y = schoolY(i * 3 + 1, t), k = .56 + (i % 3) * .07; put(c, x, y, .1 * sin(t * .8 + i), k * (1 - .06 * sin(t * 8 + i * 2)), k); F(c, FISH, p.b); c.restore(); dot(c, x + 66 * k, y - 8 * k, 8 * k, "#CFF2EA"); glow(c, "#69C8FF", x + 20 * k, y + 20 * k, 44, .45 + .3 * D * sin(t * 2 + i)); if (Q) { glow(c, "#69C8FF", x - 24 * k, y + 16 * k, 28, .5); glow(c, "#69C8FF", x + 62 * k, y + 12 * k, 24, .5); } } },
    "a-hatchet": (c, t) => { const p = pal(c, "a-hatchet", ({ m, lin }) => ({ b: lin(0, -90, 0, 110, m("#5C7F93", "#4C6F88"), m("#E9F7FA", "#B9D6E6"), m("#7FA2B4", "#5C7E96")), l: m("#22394A", "#142636", .7) })); for (let i = 0; i < 5; i++) { const x = schoolX(i * 3 + 2, t), y = -170 + (i * 2 % 5) * 86 + 18 * sin(t * .9 + i), k = .62 + (i % 3) * .14; put(c, x, y, .06 * sin(t + i), k, k); F(c, HAT, p.b); F(c, HATL, p.l); dot(c, 98, -34, 25, "#DDF3EE"); dot(c, 101, -39, 15, "#0A141C"); c.restore(); for (let q = 0; q < 4; q++) glow(c, "#7BD4FF", x + (60 - q * 34) * k, y + (92 - Math.abs(q - 1.2) * 16) * k, 26, .4 + .4 * D); } },
    "a-siphon": (c, t) => {
        // a colony that works as one animal: swimming bells in front, a long stem, a curtain of fishing threads
        const p = pal(c, "a-siphon", ({ m, lin }) => ({ s: m("#FFE0D0", "#FFC9B8", .9), b: m("#E9FBFF", "#BFE2FF", .45), th: lin(0, 0, 0, 260, m("#FFD9C9", "#FFB6A6", .6), m("#FFD9C9", "#FF9F9A", 0)) })), Y = (x) => 70 * sin(t * .6 + x * .0062) + 34 * sin(t * .42 - x * .011);
        c.translate(0, -70); c.strokeStyle = p.th; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 30; i++) { const x = 300 - i * 26, y = Y(x), l = 130 + (i * 53) % 110; c.moveTo(x, y); c.quadraticCurveTo(x - 10 + 12 * sin(t * .9 + i * .4), y + l * .5, x - 24 + 20 * sin(t * .9 + i * .4 - 1), y + l); } c.stroke();
        c.strokeStyle = p.s; c.lineWidth = 9; c.beginPath(); c.moveTo(470, Y(470)); for (let x = 440; x >= -480; x -= 46) c.lineTo(x, Y(x)); c.stroke();
        for (let i = 0; i < 9; i++) { const x = 480 - i * 20, y = Y(x); oval(c, x, y + (i % 2 ? 15 : -15), 14 + 2 * sin(t * 4 - i), 20, i % 2 ? -.5 : .5, p.b); }
        for (let i = 0; i < 18; i++) { const x = 290 - i * 44; glow(c, i % 3 ? "#59B8FF" : "#FF8E6A", x, Y(x), 40, (.25 + .5 * D) * (.55 + .45 * sin(t * 2.2 - i * .7))); }
    },
    "a-berry": (c, t) => { c.scale(1.7, 1.7); c.translate(-30, 60); ART.combjelly(c, t); },
    "a-sparks": (c, t) => { for (let i = 0; i < 16; i++) { const k = sin(t * (.5 + (i % 5) * .13) + i * 2.4); if (k < .1) continue; const x = -440 + (i * 331) % 880 + 20 * sin(t * .3 + i), y = -300 + (i * 193) % 600 + 14 * sin(t * .4 + i * 2); glow(c, i % 4 ? "#58C6FF" : "#7BFFD0", x, y, 34 + (i % 3) * 16, k * k * .9); dot(c, x, y, 3, "#E6FBFF"); } },
    "a-crown": (c, t) => ART.crownjelly(c, t),
    "a-rattail": (c, t) => {
        const p = pal(c, "a-rattail", ({ m, lin }) => ({ b: lin(0, -104, 0, 90, m("#8D8790", "#7B7A8C"), m("#58545E", "#454657"), m("#A29AA2", "#6E6D80")), f: m("#6E6872", "#565769", .6), l: m("#35323A", "#22232F", .5) })), w = t * 1.3; c.rotate(.06); swim(180, 74, 3.4, w);
        F(c, RATV, p.f); F(c, RATF, p.f); F(c, RAT, p.b); W = null; c.strokeStyle = p.l; c.lineWidth = 6; c.beginPath(); c.moveTo(222, -84); c.quadraticCurveTo(190, 0, 226, 76); c.moveTo(396, 44); c.quadraticCurveTo(350, 48, 316, 36); c.stroke(); eye(c, 330, -36, 27, "#9FB4B8", "#0C1218"); limb(c, 200, 16, 2.7 + .2 * sin(w * 1.4), 130, 40, 6, -.3, 0, 1, 0, p.f);
    },
    "a-swarm": (c, t) => {
        const p = pal(c, "a-swarm", ({ m }) => ({ b: m("#FFE2BE", "#F2D3B2"), l: m("#FFE2BE", "#DDB894", .6) })); c.strokeStyle = p.b; c.lineWidth = 15; c.beginPath(); for (let i = 0; i < 15; i++) { const x = schoolX(i, t * 1.4), y = schoolY(i, t * 1.3) * 1.3, d = i % 2 ? 1 : -1; c.moveTo(x + 22 * d, y); c.quadraticCurveTo(x, y - 26, x - 26 * d, y + 14); } c.stroke();
        c.strokeStyle = p.l; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 15; i++) { const x = schoolX(i, t * 1.4), y = schoolY(i, t * 1.3) * 1.3, d = i % 2 ? 1 : -1, s = 6 * sin(t * 11 + i); c.moveTo(x + 24 * d, y); c.lineTo(x + 54 * d, y - 14); for (let k = 0; k < 3; k++) { c.moveTo(x + (10 - k * 13) * d, y - 6); c.lineTo(x + (4 - k * 13) * d + s, y + 20); } } c.stroke();
    }
};

/* ---------- what is out there ---------- */
// ft is a depth where this animal has really been found: a filmed or tagged record, or a depth inside its published range.
const A = (id, name, ft, w, fact, src) => ({ id, name, ft, kind: "animal", w, fact, src });
const ANIMALS = [
    A("dolphin", "Bottlenose dolphin", 90, 30, "Each dolphin makes up its own whistle and keeps it for life.", "Sayigh et al., PMC11025965: a signature whistle stays fairly stable for life"),
    A("turtle", "Green sea turtle", 150, 26, "A resting green turtle can stay underwater for up to five hours.", "National Geographic Kids, Green Sea Turtle (rests up to five hours); Rice and Balazs 2008, J. Exp. Mar. Biol. Ecol. (night dives 35 to 55 m)"),
    A("sunfish", "Ocean sunfish", 350, 34, "A female ocean sunfish can carry as many as 300 million eggs.", "Australian Museum, Ocean Sunfish: up to 300 million eggs; recorded to 844 m"),
    A("bluewhale", "Blue whale", 604, 112, "On a deep dive, a blue whale's heart can slow to 2 beats a minute.", "Goldbogen et al. 2019, PNAS (PMC6911174): as low as 2 bpm; dives to 184 m, which is 604 ft"),
    A("manta", "Giant manta ray", 950, 52, "A giant manta ray can be 26 feet across.", "NOAA Fisheries, Giant Manta Ray: up to 26 ft; dives of 200 to 450 m (656 to 1,476 ft)"),
    A("nautilus", "Chambered nautilus", 1400, 19, "A nautilus can have more than 90 arms. An octopus has 8.", "NOAA National Marine Sanctuaries, Cephalopod Days: over 90 arms; lives as deep as 2,600 ft"),
    A("penguin", "Emperor penguin", 1850, 24, "The deepest bird dive on record: an emperor penguin, 1,850 feet down.", "Guinness World Records, Deepest dive by a bird: 564 m (1,850 ft)"),
    A("barreleye", "Barreleye fish", 2200, 22, "The top of its head is see-through, and its green eyes can turn inside it.", "MBARI, Barreleye fish: eyes rotate inside a transparent head; 1,500 to 2,600 ft"),
    A("giantsquid", "Giant squid", 2490, 66, "A giant squid's eye can be 10 inches wide, as big as a dinner plate.", "Smithsonian Ocean, Largest Eye in the World (10 inches); NOAA Research (filmed at 759 m, 2,490 ft, Gulf of Mexico)"),
    A("vampire", "Vampire squid", 2900, 24, "It does not drink blood. It eats drifting bits called marine snow.", "NOAA Ocean Service, Vampire squid: 2,000 to 3,000 ft, eats marine snow, does not suck blood; MBARI"),
    A("spermwhale", "Sperm whale", 3280, 88, "The sperm whale has the largest brain of any known animal.", "National Geographic, Sperm Whale: largest brain; dives as deep as 3,280 ft (NOAA Fisheries cites deeper records)"),
    A("leatherback", "Leatherback turtle", 4199, 36, "A leatherback holds the turtle dive record: 4,199 feet deep.", "Guinness World Records, Deepest dive by a chelonian: 1,280 m (4,199 ft). A 4,409 ft dive reported in 2024 is not a Guinness record yet"),
    A("viperfish", "Pacific viperfish", 4750, 26, "Its front fangs are so long that they reach up past its own eyes.", "MBARI, Pacific viperfish: fangs jut up past its own eyes; 660 to 4,900 ft"),
    A("angler", "Humpback anglerfish", 5600, 26, "Females grow to about 7 inches. Males stop at about 1 inch.", "Australian Museum and FishBase, Melanocetus johnsonii: females 18 cm, males 2.9 cm; 100 to 4,500 m (328 to 14,764 ft)"),
    A("gulper", "Pelican eel", 6500, 42, "Its mouth opens like a net, and a pink light glows near its tail.", "WHOI, Pelican eel: mouth forms a net, pink light at the tail; 1,600 to 9,800 ft"),
    A("yeticrab", "Yeti crab", 7200, 28, "Scientists first saw a yeti crab in 2005. Its arms are covered in hair.", "WHOI Oceanus, The Yeti Crab is Discovered: March 2005, about 7,200 ft (2,200 m)"),
    A("elephantseal", "Elephant seal", 7835, 46, "The deepest seal dive on record is 7,835 feet, almost 1.5 miles.", "CSIRO, Deepest diving animals: southern elephant seal, 2,388 m, which is 7,835 ft"),
    A("beakedwhale", "Cuvier's beaked whale", 9816, 62, "No mammal is known to dive deeper: 9,816 feet, almost 2 miles.", "Guinness World Records, Deepest dive by a mammal: 2,992 m (9,816 ft)"),
    A("crownjelly", "Crown jelly", 11000, 22, "When attacked, it flashes blue light, like a burglar alarm.", "MBARI, Deep-sea crown jelly (Atolla): burglar alarm of blue light; 1,600 to 16,400 ft"),
    A("enigma", "Crossota jelly", 12139, 32, "This jelly has two sets of tentacles, one long and one short.", "NOAA.gov, Beauty in motion (Okeanos Explorer, April 2016): about 3,700 m (12,139 ft), two sets of tentacles, short and long"),
    A("casper", "Ghost octopus", 14075, 24, "Most octopuses have color cells in their skin. This one has none.", "NOAA Ocean Exploration, Hohonu Moana 2016: 4,290 m, which is 14,075 ft; no chromatophores"),
    A("tripod", "Tripod fish", 15400, 30, "It stands on three long fins and waits for food to drift by.", "Fishes of Australia, Bathypterois grallator: stands on long fin rays, eats drifting plankton; 900 to 4,720 m (to 15,486 ft)"),
    A("seapig", "Sea pig", 17500, 26, "A sea pig is a sea cucumber that walks on long tube feet.", "MBARI, Sea pig (Scotoplanes): long, stilt-like tube feet; 3,300 to 19,500 ft"),
    A("bigfin", "Bigfin squid", 20381, 48, "No squid has been seen deeper than this kind, filmed 20,381 feet down.", "Guinness World Records, Deepest squid: bigfin squid, 6,212 m (20,381 ft), Philippine Trench"),
    A("dumbo", "Dumbo octopus", 22825, 28, "The deepest octopus on record was a dumbo octopus, at 22,825 feet.", "Guinness World Records, Deepest octopus: 6,957 m (22,825 ft), Java Trench"),
    A("prawn", "Deep-sea prawn", 25272, 30, "The deepest prawn ever filmed swam by at 25,272 feet.", "Guinness World Records, Deepest decapod: Benthesicymus crenatus, 7,703 m (25,272 ft), Japan Trench"),
    A("snailfish", "Snailfish", 27349, 30, "The deepest fish ever filmed was a snailfish, at 27,349 feet.", "Guinness World Records, Deepest fish: 8,336 m (27,349 ft), Izu-Ogasawara Trench, 2022"),
    A("supergiant", "Supergiant amphipod", 29301, 28, "It is the largest amphipod in the world, up to 13 inches long.", "Guinness World Records, Largest amphipod: up to 34 cm; Univ. of Western Australia 2025: recorded to 8,931 m, which is 29,301 ft"),
    A("tubeworms", "Trench tube worms", 31276, 36, "They live on chemicals from the seafloor instead of sunlight.", "Peng et al. 2025, Nature, and Univ. of Southern Denmark: tube worm communities down to 9,533 m (31,276 ft), fuelled by chemicals"),
    A("combjelly", "Comb jelly", 32940, 28, "Comb jellies have been seen 32,940 feet down, deeper than Everest is tall.", "Jamieson et al. 2023, Marine Biology: 10,040 m, Kermadec Trench (32,940 ft; the Guinness page converts it wrongly)"),
    A("amphipods", "Trench amphipods", 34450, 34, "Some trench amphipods wear a coat of aluminum gel on their shells.", "Kobayashi et al. 2019, PLoS ONE (PMC6449124): Hirondellea gigas, aluminum hydroxide gel, caught at 10,897 m in the Challenger Deep"),
    A("xeno", "Xenophyophores", 34911, 34, "Each one is a single cell, and it can be over 4 inches wide.", "Scripps Institution of Oceanography 2011: 10,641 m, which is 34,911 ft, Mariana Trench; often over 10 cm (4 inches)")
];
export const LIFE = [...ANIMALS, ...PLACES].sort((a, b) => a.ft - b.ft);
export const AMBIENT = [
    { id: "a-school", from: 10, to: 900, w: 34, n: 3 }, { id: "a-moon", from: 60, to: 1600, w: 11, n: 4 }, { id: "a-krill", from: 250, to: 2600, w: 30, n: 3 }, { id: "a-salps", from: 500, to: 3200, w: 30, n: 2 },
    { id: "a-lantern", from: 1300, to: 4200, w: 30, n: 3 }, { id: "a-hatchet", from: 1000, to: 4600, w: 26, n: 2 }, { id: "a-siphon", from: 1200, to: 9500, w: 60, n: 2 }, { id: "a-berry", from: 1500, to: 12000, w: 8, n: 3 },
    { id: "a-sparks", from: 2200, to: 27000, w: 60, n: 3 }, { id: "a-crown", from: 3300, to: 16000, w: 11, n: 2 }, { id: "a-rattail", from: 8000, to: 19000, w: 22, n: 2 }, { id: "a-swarm", from: 20000, to: 35700, w: 22, n: 3 }
];
const DARK = {}; LIFE.forEach((x) => { DARK[x.id] = clamp((x.ft - 200) / 3600, 0, 1); });
export function draw(ctx, id, t, w, o = {}) {
    const f = ART[id] || AMB[id];
    if (!f) { drawPlace(ctx, id, t, w, o); return; }
    ctx.save();
    const s = w / 1000; ctx.scale(s, s); ctx.lineCap = ctx.lineJoin = "round";
    A0 = ctx.globalAlpha; Q = o.quality === 0 ? 0 : 1; D = o.dark == null ? DARK[id] || 0 : clamp(o.dark, 0, 1); W = null;
    f(ctx, t); W = null;
    ctx.restore();
}
