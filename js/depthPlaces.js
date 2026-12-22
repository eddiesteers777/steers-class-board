/* ==========================================
   Anchor Board — Depth Finder, the places met on the way down (landmarks and things). Dec 22 2026. js/depthLife.js merges
   these with the animals, so everyone else imports that file.
   Every depth is a real one; where the number comes from is in src. The tower, the canyon and the mountain are not under
   water: they are drawn as pale line drawings hanging in the sea, with a tick at the depth they would reach.
   Wrecks where people died are drawn quietly: dark, still, no lights on board, nobody in the picture.

   How a drawing is made: the still part is painted once per size on its own canvas (paint), then copied each frame; only
   small things move on top (move). Everything is drawn in units where the picture is 100 wide and y = 0 is the true depth.
   A picture goes from top to bot in those units (moving parts too), so it can reach further up than down; art is where
   the still part starts when only moving parts go higher; half is half its width when that is less than 50.
========================================== */
export const PLACES = [
    { id: "p-forest", name: "Sunken Cypress Forest", ft: 60, w: 78, top: -8, bot: 46, fact: "This cypress forest off Alabama grew about 60,000 years ago.", src: "NPR 2018 (about 60 ft down, 50,000 to 70,000 years); NOAA Ocean Exploration (nearly 60,000 years); LSU 2024 (more than 60,000)" },
    { id: "p-drum", name: "USS Drum", ft: 300, w: 62, top: -18, bot: 10, fact: "This WWII submarine, now in Mobile, Alabama, was built to dive 300 feet.", src: "Encyclopedia of Alabama, USS Drum (SS-228): designed to operate at up to 300 ft" },
    { id: "p-scuba", name: "Deepest Scuba Dive", ft: 1090, w: 34, top: -74, bot: 74, fact: "The 2014 record took about 12 minutes going down and nearly 15 hours coming up.", src: "Guinness World Records, Ahmed Gabr, Sept 18 2014: 1,090 ft 4.5 in" },
    { id: "p-tower", name: "Burj Khalifa, Upside Down", ft: 2717, w: 92, top: -75, bot: 5, half: 24, fact: "This tower is 2,717 feet tall. Turned upside down, its tip would reach here.", src: "Guinness World Records and CTBUH: 828 m, 2,717 ft" },
    { id: "p-brine", name: "Lake Under the Sea", ft: 3300, w: 74, top: -16, bot: 32, fact: "This salty lake on the sea floor is 100 feet around and 12 feet deep.", src: "Nautilus Live (Ocean Exploration Trust) 2015, Gulf of Mexico brine pool: nearly 3,300 ft down" },
    { id: "p-whale", name: "Whale Skeleton", ft: 4070, w: 66, top: -24, bot: 28, fact: "One whale skeleton can feed deep sea life for years, even decades.", src: "Scientific American (C. Little 2010): first one seen, 1987, 1,240 m; NOAA Ocean Service, whale fall" },
    { id: "p-canyon", name: "Grand Canyon Deep", ft: 6000, w: 92, top: -60, bot: 14, fact: "At its deepest, the Grand Canyon drops 6,000 feet from rim to river.", src: "National Park Service, Grand Canyon FAQ" },
    { id: "p-greek", name: "Ancient Greek Ship", ft: 6600, w: 60, top: -42, bot: 28, fact: "This ship sank about 2,400 years ago, and its mast and rudders are still there.", src: "University of Southampton 2018 (more than 2 km down, Black Sea) and Smithsonian Magazine (mast, rudders)" },
    { id: "p-endurance", name: "Endurance", ft: 9869, w: 72, top: -34, bot: 28, fact: "Shackleton's ship sank in 1915 and was found in 2022. All 28 men survived.", src: "CBS News 2022 (9,869 ft, Weddell Sea) and Smithsonian Magazine 2022 (all 28 men)" },
    { id: "p-titanic", name: "Titanic", ft: 12500, w: 94, top: -40, bot: 30, fact: "The Titanic rests over 2 miles down, near the ocean's average depth.", src: "NOAA.gov, R.M.S. Titanic history: 12,500 ft; NOAA Ocean Exploration: average depth 12,080 ft" },
    { id: "p-rocket", name: "Moon Rocket Engine", ft: 14000, w: 54, top: -30, bot: 36, fact: "Part of an engine that helped launch Apollo 11 to the moon was found here.", src: "Space.com 2013: 14,000 ft down, serial number matches Apollo 11 F-1 engine 5" },
    { id: "p-vents", name: "Black Smokers", ft: 16273, w: 70, top: -88, bot: 28, art: -44, fact: "Water gushes out near 750 °F, and the pressure keeps it from boiling.", src: "Nature Communications 2012 (PMC3274706), Beebe Vent Field: 4,960 m, over 400 °C; BBC Wildlife: 401 °C, pressure stops boiling" },
    { id: "p-nodules", name: "Metal Nodules", ft: 18000, w: 84, top: -26, bot: 32, fact: "These metal lumps grow less than half a centimeter in a million years.", src: "NOAA Ocean Exploration (growth); Smithsonian Ocean (found 13,000 to 19,000 ft down)" },
    { id: "p-roberts", name: "USS Samuel B. Roberts", ft: 22523, w: 84, top: -32, bot: 28, fact: "Lost in battle in 1944, this Navy ship is the deepest wreck found so far.", src: "Guinness World Records: 6,865 m, 22,523 ft (first reported as 22,621)" },
    { id: "p-everest", name: "Mount Everest, Upside Down", ft: 29032, w: 90, top: -64, bot: 12, fact: "Mount Everest turned upside down would end here, 29,032 feet below the waves.", src: "National Geographic Education: 29,032 ft" },
    { id: "p-trieste", name: "Trieste, 1960", ft: 35797, w: 46, top: -24, bot: 42, fact: "Two people rode the Trieste to the bottom in 1960. Going down took almost 5 hours.", src: "Naval History and Heritage Command: 35,797 ft, Jan 23 1960" }
].map((p) => Object.assign(p, { kind: "place" }));
const BY = {}; PLACES.forEach((p) => { BY[p.id] = p; });

/* ---------- brushes ---------- */
const P = (d) => new Path2D(d);
const lin = (g, x0, y0, x1, y1, ...stops) => { const k = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? k.addColorStop(s[0], s[1]) : k.addColorStop(i / (stops.length - 1), s))); return k; };
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** A shape with light catching its upper edges: the shape in the rim colour, then its body moved a little away from the light. */
function lit(g, p, body, rim, dx = 0.35, dy = 0.5) { g.save(); g.clip(p); g.fillStyle = rim; g.fill(p); g.translate(dx, dy); g.fillStyle = body; g.fill(p); g.restore(); }
function line(g, d, col, w = 0.4) { g.strokeStyle = col; g.lineWidth = w; g.stroke(typeof d === "string" ? P(d) : d); }
function glow(g, x, y, rx, ry, rgb, a) { g.save(); g.translate(x, y); g.scale(rx, ry); const k = g.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, `rgba(${rgb},${a})`); k.addColorStop(0.45, `rgba(${rgb},${a * 0.45})`); k.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = k; g.fillRect(-1, -1, 2, 2); g.restore(); }
/** Water between us and what is painted so far: only tints pixels already there. */
function haze(g, fill) { g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = fill; g.fillRect(-60, -200, 120, 300); g.restore(); }
/** Fades the picture out at its edges so ground never ends in a cut line. */
function fade(g, top, bot, { side = 16, up = 0, down = 14 } = {}) {
    g.save(); g.globalCompositeOperation = "destination-in"; const h = bot - top;
    if (side) { g.fillStyle = lin(g, -50, 0, 50, 0, [0, "rgba(0,0,0,0)"], [side / 220, "rgba(0,0,0,.18)"], [side / 100, "#000"], [1 - side / 100, "#000"], [1 - side / 220, "rgba(0,0,0,.18)"], [1, "rgba(0,0,0,0)"]); g.fillRect(-60, top, 120, h); }
    if (up || down) { g.fillStyle = lin(g, 0, top, 0, bot, [0, up ? "rgba(0,0,0,0)" : "#000"], [up / h, "#000"], [1 - down / h, "#000"], [1, down ? "rgba(0,0,0,0)" : "#000"]); g.fillRect(-60, top, 120, h); }
    g.restore();
}
/** A stretch of sea floor: a soft rolling line, lit from above. */
function floor(g, y, amp, seed, top, low, rim, bot = 40) {
    const r = rnd(seed); let d = `M-60 ${y}`, x = -60; const ph = r() * 6; const at = (q) => y + Math.sin(q * 0.07 + ph) * amp + Math.sin(q * 0.17 + ph * 2) * amp * 0.4;
    d = `M-60 ${at(-60)}`; for (x = -56; x <= 60; x += 4) d += ` L${x} ${at(x).toFixed(2)}`; const edge = P(d), p = P(d + ` L60 ${bot + 5} L-60 ${bot + 5}Z`);
    g.fillStyle = lin(g, 0, y - amp, 0, bot, top, low); g.fill(p); if (rim) line(g, edge, rim, 0.35); return at;
}

/* ---------- the places ---------- */
const DRAW = {};
/* Alabama's underwater forest: broken trunks on flared cypress feet, a fallen log, sea whips. Bright, shallow water. */
function cypress(g, x, y, h, w, lean, body, rim, groove, seed) {
    const r = rnd(seed), T = w * 0.3, tx = x + lean, b = y - h * 0.3, n = 5;
    // up the left side, across the broken top, down the right, then the lobes of the foot
    let d = `M${x - w} ${y + 0.8} C${x - w * 0.66} ${y - h * 0.05} ${x - w * 0.46} ${y - h * 0.14} ${x - w * 0.4} ${b} C${x - w * 0.36} ${y - h * 0.5} ${tx - T * 1.1} ${y - h * 0.7} ${tx - T} ${y - h * 0.93}`;
    for (let i = 0; i <= n; i++) d += ` L${tx - T + (i + 0.4) / (n + 0.8) * T * 2} ${y - h * (i % 2 ? 0.9 - r() * 0.05 : 0.98 + r() * 0.06)}`;
    d += ` L${tx + T} ${y - h * 0.88} C${tx + T * 1.1} ${y - h * 0.66} ${x + w * 0.36} ${y - h * 0.48} ${x + w * 0.4} ${b} C${x + w * 0.46} ${y - h * 0.14} ${x + w * 0.7} ${y - h * 0.04} ${x + w} ${y + 0.8}`;
    for (let i = 4; i >= 0; i--) { const q = x - w + (i / 5) * w * 2; d += ` Q${q + w * 0.2} ${y + w * 0.16} ${q} ${y + 0.8 + (i ? -w * 0.05 : 0)}`; }
    const p = P(d + "Z"); lit(g, p, body, rim, w * 0.055, 0.12); g.save(); g.clip(p);
    [-0.58, -0.2, 0.2, 0.6].forEach((k) => { g.fillStyle = groove; g.fill(P(`M${x + w * (k - 0.1)} ${y + 2} C${x + w * k * 0.7} ${y - h * 0.08} ${x + w * k * 0.44} ${y - h * 0.18} ${tx + T * k} ${y - h * (0.6 + r() * 0.3)} C${x + w * k * 0.5 + w * 0.05} ${y - h * 0.18} ${x + w * k * 0.8 + w * 0.05} ${y - h * 0.08} ${x + w * (k + 0.13)} ${y + 2}Z`)); });
    g.restore(); return p;
}
const limb = (g, d, body, rim) => lit(g, P(d), body, rim, 0.12, 0.25);
const knee = (g, x, y, h, body, rim) => lit(g, P(`M${x - h * 0.36} ${y + 0.5} C${x - h * 0.2} ${y - h * 0.3} ${x - h * 0.17} ${y - h} ${x} ${y - h} C${x + h * 0.18} ${y - h} ${x + h * 0.2} ${y - h * 0.3} ${x + h * 0.38} ${y + 0.5}Z`), body, rim, 0.2, 0.15);
function anemone(g, x, y, r, col, tip) { for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + 0.84 * i / 8), q = r * (0.8 + (i % 3) * 0.14); line(g, `M${x + Math.cos(a) * r * 0.2} ${y} Q${x + Math.cos(a) * q * 0.5} ${y + Math.sin(a) * q * 0.75} ${x + Math.cos(a) * q} ${y + Math.sin(a) * q}`, i % 2 ? tip : col, r * 0.17); } }
DRAW["p-forest"] = {
    paint(g, p) {
        // three rows of trees, each nearer one darker and sharper
        const F = "rgba(44,146,172,.55)", FR = "rgba(150,230,228,.5)", FG = "rgba(36,130,156,.4)";
        [[-39, 16, 13, 3, 0.6], [-28, 15.6, 18, 3.6, -0.5], [-6, 15.4, 15, 3.2, 0.4], [4, 15.6, 20, 3.8, 0.5], [17, 15.8, 12, 3, -0.4], [40, 16, 17, 3.4, 0.4]].forEach(([x, y, h, w, l], i) => cypress(g, x, y, h, w, l, F, FR, FG, 11 + i));
        floor(g, 16, 0.7, 11, "#57b3ba", "#2a869b", "rgba(205,248,236,.5)");
        const M = lin(g, 0, -4, 0, 21, "#2a8094", "#1d6a80"), MR = "rgba(172,236,228,.9)", MG = "rgba(12,80,100,.5)";
        cypress(g, -20, 20.4, 23, 6, 1, M, MR, MG, 31); limb(g, "M-17.8 5 L-12.8 1.4 L-11.4 -2.4 L-10.8 -2 L-11.6 1.4 L-9 .2 L-8.8 .7 L-12.4 2.8 L-17.4 7Z", "#257a8e", MR);
        cypress(g, 11.4, 20, 15, 5, -0.6, M, MR, MG, 37); [[-13, 20.6, 3.4], [-28.4, 20.8, 2.6], [17.6, 20.4, 2.8], [4.6, 20.6, 2.2], [-10.6, 21, 2]].forEach(([x, y, h]) => knee(g, x, y, h, "#22758b", MR));
        floor(g, 21.4, 0.8, 5, "#3b98a4", "#14647b", "rgba(195,244,232,.42)");
        // the fallen trunk, root plate to the left
        const log = P("M-46 27 C-37 24.4 -22 24.2 -6 26 L-2.4 25.2 L-4 27 L-.8 27.7 L-4.4 28.5 L-2.6 30 L-7 29.8 C-22 29.2 -36 29 -47 31.4 C-48.4 30 -48 28 -46 27Z"), N = lin(g, 0, 0, 0, 32, "#17586b", "#0a3e50"), NR = "#b2efe6", NG = "rgba(3,40,56,.55)";
        lit(g, log, lin(g, 0, 24, 0, 31, "#1c6377", "#0a4155"), NR, 0.1, 0.5); g.save(); g.clip(log); ["M-48 28.2 C-36 25.8 -20 25.6 -4 27", "M-46 29.8 C-34 27.4 -20 27.2 -6 28.6"].forEach((d) => line(g, d, "rgba(5,48,68,.5)", 0.4)); g.restore();
        limb(g, "M-27 25 L-28.6 21.2 L-31.6 18.6 L-31 18 L-28.2 20 L-28.4 17.6 L-27.8 17.6 L-27.2 20.8 L-24.8 25.2Z", "#1a5d71", NR);
        // the near tree
        cypress(g, 31, 30.4, 35, 11, -1.6, N, NR, NG, 59); limb(g, "M33 6 L38.6 2.2 L41 -3.4 L41.8 -3 L40.4 1.4 L44.4 -.4 L44.6 .3 L39.6 3.6 L33.4 9Z", "#155366", NR); limb(g, "M27.4 11 L23.4 7.6 L22.2 3 L21.5 3.2 L22.3 7.2 L19.8 6 L19.5 6.6 L23 9.4 L27.4 14Z", "#0f485b", NR);
        [[13.4, 30.6, 5], [17, 31.2, 3.2], [46, 31.4, 4.4], [9.6, 31, 2.4]].forEach(([x, y, h]) => knee(g, x, y, h, "#0e4a5e", NR));
        anemone(g, -16.6, 10.6, 1.3, "rgba(240,170,146,.9)", "rgba(255,214,196,.9)"); anemone(g, 27.4, 17.6, 1.5, "#f0a68c", "#ffd3bd"); anemone(g, 26, 24.6, 1.7, "#ee9f86", "#ffd0ba"); anemone(g, -19.6, 24.8, 1.9, "#ee9f86", "#ffd0ba"); anemone(g, -38, 25.4, 1.5, "#f0a68c", "#ffd9c6"); 
        // the nearest wood is brown even down here
        g.save(); g.globalCompositeOperation = "source-atop"; glow(g, 31, 16, 13, 26, "150,96,60", 0.24); glow(g, -24, 27.4, 26, 5, "150,96,60", 0.22); g.restore();
        floor(g, 31.6, 0.9, 23, "#24808f", "#1d7ba3", "rgba(170,236,226,.4)", 42);
        const r = rnd(9); g.fillStyle = "rgba(190,240,230,.26)"; for (let i = 0; i < 54; i++) { const y = 32.8 + r() * 8; g.beginPath(); g.ellipse(-50 + r() * 100, y, 0.3 + r() * 0.5, 0.14 + r() * 0.16, 0, 0, 7); g.fill(); }
        fade(g, p.top, p.bot, { side: 26, up: 2, down: 15 });
    },
    move(g, t, dark, low, still) {
        still(); if (low) return;
        // light through the waves, sliding over the sand, and sea whips leaning with the swell
        g.lineWidth = 0.32; g.strokeStyle = "#e2fff4"; for (let i = 0; i < 8; i++) { const x = ((i * 13.7 + t * 1.1) % 74) - 37, y = 22.6 + (i * 37 % 60) / 22, a = Math.sin(t * 0.8 + i * 1.9); g.globalAlpha = 0.16 + 0.11 * a; g.beginPath(); g.moveTo(x - 4, y); g.quadraticCurveTo(x - 1.5, y - 0.7 + a * 0.3, x + 0.6, y); g.quadraticCurveTo(x + 2.4, y + 0.6, x + 5, y - 0.2); g.stroke(); }
        g.globalAlpha = 1; whips(g, t, WHIPS, "#c8705f", 0.46);
    }
};
const WHIPS = [[-2.4, 31.6, 9], [0, 31.8, 6.4], [-4.8, 31.8, 6.8], [22, 32, 6], [-34, 31.4, 7.4], [-36, 31.6, 5]];
function whips(g, t, list, col, lw) { g.strokeStyle = col; g.lineWidth = lw; for (let i = 0; i < list.length; i++) { const [x, y, h] = list[i], s = Math.sin(t * 0.9 + x * 0.12) * h * 0.13 + (i % 2 ? 0.6 : -0.6); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * 0.2, y - h * 0.6, x + s * 1.5, y - h); g.moveTo(x + s * 0.05, y - h * 0.3); g.quadraticCurveTo(x + 1.5 + s * 0.3, y - h * 0.5, x + 1.7 + s * 1.2, y - h * 0.82); g.stroke(); } }

/* USS Drum, side on, facing right: a Gato class boat 311 feet long. */
DRAW["p-drum"] = {
    paint(g) {
        const hull = P("M-47.6 -1.6 L-40 -2.5 C-28 -3 -14 -3.1 0 -3.2 C16 -3.3 32 -4 47.4 -5.6 C47.9 -5 47.6 -4 46.8 -2.9 C45.4 -.6 44 1.6 41.4 3 C38.6 4.2 30 4.5 16 4.6 L-20 4.6 C-32 4.5 -40 3 -45 .8 C-46.8 0 -47.8 -.8 -47.6 -1.6Z");
        // rudder, screws, planes behind the hull
        g.fillStyle = "#0a3a58"; g.fill(P("M-45.4 1 L-41.4 1.6 L-40.6 5.6 L-44.6 5.6Z")); g.fill(P("M-38 2.8 L-33 3.2 L-33 4.4 L-38 4.2Z")); g.fillStyle = "#5fa9c9"; g.beginPath(); g.ellipse(-39, 3.6, 0.5, 2.2, 0, 0, 7); g.fill();
        // fairwater and shears
        const sail = P("M-10.6 -3 L-10.4 -4.9 L-5.8 -5 L-5.6 -7.2 C-5.6 -7.7 -5.2 -8 -4.6 -8 L3.6 -8 C4.6 -8 5.2 -7.6 5.3 -6.9 L5.4 -5 L9.4 -4.9 L9.7 -3.1Z");
        g.fillStyle = "#0c4263"; g.fill(P("M-2.4 -8 L-1.9 -12.6 L-1 -12.6 L-.6 -8Z M.6 -8 L1 -12.2 L1.8 -12.2 L2.3 -8Z")); line(g, "M-1.5 -12.4 L-1.5 -16.4 M1.4 -12 L1.4 -15.2 M-3.6 -8 L-3.6 -11.8", "#0c4263", 0.42); line(g, "M-1.7 -12.4 L-1.7 -16.4 M1.2 -12 L1.2 -15.2", "rgba(178,228,244,.7)", 0.14);
        line(g, "M-1.5 -12.6 L-44 -2 M1.4 -12.2 L45 -5", "rgba(12,56,84,.55)", 0.13);
        lit(g, sail, lin(g, 0, -8, 0, -3, "#17587d", "#0d4163"), "#b9e8f4", 0.14, 0.32);
        line(g, "M-10.2 -4.9 L-10.2 -6.3 M-8.4 -4.9 L-8.4 -6.3 M-6.6 -5 L-6.6 -6.3 M-10.4 -6.3 L-5.8 -6.3 M5.4 -6.2 L9.2 -6.2 M7.4 -5 L7.4 -6.2 M9.1 -5 L9.1 -6.2", "#15557a", 0.2); [-3.6, -1.9, -0.2, 1.5, 3.2].forEach((x) => { g.fillStyle = "rgba(4,34,54,.7)"; g.fillRect(x, -6.9, 0.8, 0.5); });
        // deck gun
        g.fillStyle = "#0f4666"; g.fill(P("M15.4 -3.4 L15.8 -5 L18 -5 L18.6 -3.5Z")); line(g, "M17 -5 L23.6 -5.7", "#0f4666", 0.42);
        lit(g, hull, lin(g, 0, -5, 0, 5, [0, "#1d668c"], [0.36, "#14527a"], [0.62, "#0a3a5a"], [1, "#06283f"]), "#c4eef7", 0.1, 0.42);
        g.save(); g.clip(hull); line(g, "M-46 -.7 C-30 -1.3 10 -1.4 46 -3.1", "rgba(4,32,52,.65)", 0.22); line(g, "M-40 .9 C-20 .5 18 .4 40 -.4", "rgba(160,218,238,.32)", 0.3);
        for (let x = -39; x < 41; x += 1.5) { g.fillStyle = "rgba(4,30,48,.62)"; g.fillRect(x, -2 - (x > 8 ? (x - 8) * 0.028 : 0), 0.8, 0.36); } [-26, -12, 6, 24].forEach((x) => line(g, `M${x} -.6 L${x} 4.6`, "rgba(4,30,48,.28)", 0.16)); g.restore();
        g.fillStyle = "#0c4061"; g.fill(P("M35.4 -2.6 L40.8 -2.9 L40 -1.7 L36 -1.6Z")); line(g, "M35.4 -2.7 L40.8 -3", "#9fd9ea", 0.18); line(g, "M41 -5 L41 -6.6 L46.6 -7.2 L47 -5.6 M43.8 -5.2 L43.8 -6.9", "rgba(16,74,104,.9)", 0.18);
        haze(g, lin(g, -50, 0, 50, 0, "rgba(28,126,172,.42)", "rgba(28,126,172,0)"));
    },
    move(g, t, dark, low, still) {
        g.save(); g.translate(0, Math.sin(t * 0.5) * 0.5); g.rotate(Math.sin(t * 0.37) * 0.007); still(); g.restore(); if (low) return;
        // a few bubbles left along the wake
        g.fillStyle = "rgba(208,242,250,.5)"; for (let i = 0; i < 9; i++) { const a = (t * 0.16 + i * 0.37) % 1; g.globalAlpha = (1 - a) * 0.7; g.beginPath(); g.arc(-40 - a * 7 + Math.sin(i * 5 + t) * 0.4, 1 - a * 12 - (i % 3), 0.18 + (i % 4) * 0.09 + a * 0.2, 0, 7); g.fill(); } g.globalAlpha = 1;
    }
};

/* The deepest scuba dive: one diver, a weighted line, a small lamp. */
DRAW["p-scuba"] = {
    paint(g, p) {
        line(g, "M20 -80 L20 60", "rgba(188,224,242,.6)", 0.55); [-62, -38, -14, 10, 34].forEach((y) => { g.fillStyle = "rgba(214,238,248,.8)"; g.fill(P(`M20.4 ${y} L27 ${y + 1.2} L27 ${y + 4.6} L20.4 ${y + 4}Z`)); });
        g.save(); g.translate(-3, 4); g.rotate(0.62);
        const B = "#0a2c4a", M = "#134468", R = "#a5d8ef";
        const arm = (d, w, c) => { line(g, d, R, w); g.save(); g.translate(0.35, 0.55); line(g, d, c, w - 0.5); g.restore(); };
        // far leg and fin
        arm("M-9 1 L-24 5.6 L-37 1.4", 5, "#0b2c48"); lit(g, P("M-36 -.8 L-39 3.6 C-46 4 -53 2.6 -58 -1.4 C-51 -3.4 -43 -3.6 -36 -.8Z"), "#0b2c48", "#7fb9d8");
        // tanks
        arm("M14.5 -10.6 L-6 -10.6", 7.4, "#1c5a80"); arm("M15.4 -7.4 L-5 -7.4", 7.6, M); line(g, "M17.6 -11 L20.6 -9.8 M18.4 -7.6 L21 -8.4", "#8fc7e2", 1.1);
        // body, near leg, fin
        arm("M-6 0 L-21 -2 L-35 -9", 6.2, B); lit(g, P("M-34 -12.2 L-37.6 -7.2 C-45 -8 -52.4 -11 -57 -16.6 C-49.6 -17.6 -41 -16.6 -34 -12.2Z"), "#0d3553", R);
        lit(g, P("M19.6 -5.4 C22 -3 22 4 18.6 5.8 C10 8 0 6.6 -8.4 4.4 C-11 2 -11 -2.6 -8 -4.4 C2 -6.6 12 -7 19.6 -5.4Z"), B, R, 0.3, 0.8); line(g, "M4 -6 C5 0 4 4 2.6 7 M12.6 -6.4 C14.6 -2 14 3 12.4 7.2", "rgba(120,184,216,.45)", 0.8);
        // stage bottle under the arm
        arm("M12 10.4 L-7 9.2", 5.2, "#184f74"); line(g, "M14.6 10.6 L17.4 10", "#8fc7e2", 1);
        // head, mask, hose
        lit(g, P("M21.6 -6 C26.6 -8.8 33.4 -6.8 34.4 -1 C35 3.4 31 6.2 26.4 5.4 C22 4.6 19.4 -1.6 21.6 -6Z"), B, R, 0.3, 0.8); lit(g, P("M31.6 -4.6 L36 -2.6 L35.4 2.2 L31.4 1.8 C30.6 -.4 30.6 -2.8 31.6 -4.6Z"), "#3f8fb8", "#d9f3fb"); line(g, "M20.6 -9.4 C30 -14 40 -4 34 4.6", "#0c3352", 1.2); g.fillStyle = "#17496d"; g.beginPath(); g.arc(33.4, 4.8, 2, 0, 7); g.fill();
        // arm and lamp
        arm("M15 2.6 L23 11.6 L36 10.6", 4.6, B); lit(g, P("M35.4 8.4 L42 8 L42.4 13 L35.8 12.8Z"), "#1c5a80", R);
        g.restore(); fade(g, p.top, p.bot, { side: 0, up: 26, down: 22 });
    },
    move(g, t, dark, low, still) {
        const s = Math.sin(t * 0.7); g.save(); g.translate(s * 0.7, Math.sin(t * 0.9) * 0.9);
        beam(g, 24, 38, 0.86, 46, 0.34, "214,240,255", 0.34 + 0.03 * s); still();
        if (!low) { g.strokeStyle = "rgba(214,240,250,.75)"; g.lineWidth = 0.35; for (let i = 0; i < 12; i++) { const a = (t * 0.22 + i / 12 + (i % 3) * 0.02) % 1, r = 0.7 + (i % 4) * 0.4 + a * 1.4; g.globalAlpha = (1 - a) * 0.85; g.beginPath(); g.ellipse(17 + Math.sin(i * 4 + a * 9) * (1 + a * 4), 16 - a * 88, r, r * 0.8, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
        g.restore();
    }
};
/** A soft lamp beam from x, y along the angle a. The gradient is made once per colour and drawn scaled. */
const beams = new Map();
function beam(g, x, y, a, len, spread, rgb, al) {
    let s = beams.get(rgb + spread); if (!s) { s = document.createElement("canvas"); s.width = 200; s.height = 128; const c = s.getContext("2d"), h = 60; for (let i = 0; i < 14; i++) { const q = h * (1 - i / 14); c.fillStyle = lin(c, 0, 0, 200, 0, ...[0.16, 0.085, 0.04, 0.014, 0.003, 0].map((v) => `rgba(${rgb},${v})`)); c.beginPath(); c.moveTo(0, 64 - 3); c.lineTo(200, 64 - q); c.lineTo(200, 64 + q); c.lineTo(0, 64 + 3); c.fill(); } beams.set(rgb + spread, s); }
    g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = al * 2; const q = len * Math.tan(spread); g.drawImage(s, 0, -q, len, q * 2); g.restore();
}

/* ---- the three comparisons: pale line drawings ---- */
const INK = "196,224,244";
/** The depth tick beside a tip: a short level line each side with a small stop. */
function tick(g, gap, len) { line(g, `M${-gap - len} 0 L${-gap} 0 M${gap} 0 L${gap + len} 0`, `rgba(${INK},.8)`, 0.45); line(g, `M${-gap - len} -1.4 L${-gap - len} 1.4 M${gap + len} -1.4 L${gap + len} 1.4`, `rgba(${INK},.8)`, 0.45); }
DRAW["p-tower"] = {
    paint(g, p) {
        g.save(); g.scale(0.435, 0.435); // drawn 172 units tall, then brought down to fit the picture
        // half width of each wing as it steps in, from the tip up (d in units of height)
        const wing = (st, side) => { let d = "M0 0"; let x = 0; st.forEach(([y, w]) => { d += ` L${side * x} ${-y} L${side * w} ${-y}`; x = w; }); return d + ` L${side * x} -172 L0 -172Z`; };
        const L = wing([[48, 1.6], [58, 3.2], [70, 5], [84, 7], [99, 9.4], [115, 11.8], [132, 14.4], [150, 17]], -1), R = wing([[44, 1.6], [53, 3], [64, 4.6], [77, 6.6], [91, 8.8], [107, 11.2], [123, 13.8], [141, 16.4]], 1);
        const C = "M0 0 L-.35 -20 L-.8 -20 L-.8 -36 L-1.6 -36 L-1.6 -61 L-2.6 -61 L-2.6 -88 L-3.8 -88 L-3.8 -119 L-5 -119 L-5 -172 L5 -172 L5 -119 L3.8 -119 L3.8 -88 L2.6 -88 L2.6 -61 L1.6 -61 L1.6 -36 L.8 -36 L.8 -20 L.35 -20Z";
        glow(g, 0, -80, 40, 100, "70,130,180", 0.2);
        g.fillStyle = `rgba(${INK},.2)`; g.fill(P(L)); g.fillStyle = `rgba(${INK},.08)`; g.fill(P(R)); g.fillStyle = `rgba(${INK},.2)`; g.fill(P(C));
        [L, R].forEach((d, i) => { g.save(); g.clip(P(d)); const s = i ? 1 : -1; for (let x = 0.9; x < 18; x += 1.15) line(g, `M${s * x} -172 L${s * x} 0`, `rgba(${INK},${i ? 0.16 : 0.26})`, 0.16); g.restore(); line(g, d, `rgba(${INK},${i ? 0.5 : 0.75})`, 0.34); });
        g.save(); g.clip(P(C)); for (let x = -4.5; x < 5; x += 0.9) line(g, `M${x} -172 L${x} -36`, `rgba(${INK},.2)`, 0.14); g.restore(); line(g, C, `rgba(${INK},.85)`, 0.36);
        // plant floors, the darker bands every so often
        [66, 92, 120, 146].forEach((y) => { const w = y < 70 ? 4 : y < 95 ? 8 : y < 125 ? 11.6 : 15.6; line(g, `M${-w} ${-y} L${w} ${-y}`, `rgba(${INK},.45)`, 0.8); });
        tick(g, 3, 13); g.restore(); fade(g, p.top, p.bot, { side: 0, up: 42, down: 0 });
    },
    move(g, t, dark, low, still) { still(); if (low) return; const a = (t * 0.07) % 1.5; if (a < 1) { g.globalAlpha = Math.sin(a * Math.PI) * 0.5; dot(g, -0.4, -53 + a * 53, 4 - a * 3, 7, "205,232,250"); g.globalAlpha = 1; } }
};
/** A soft round light, copied from one small picture per colour. */
const dots = new Map();
function dot(g, x, y, rx, ry, rgb) { let s = dots.get(rgb); if (!s) { s = document.createElement("canvas"); s.width = s.height = 64; const c = s.getContext("2d"); c.setTransform(32, 0, 0, 32, 32, 32); glow(c, 0, 0, 1, 1, rgb, 1); dots.set(rgb, s); } g.drawImage(s, x - rx, y - ry, rx * 2, ry * 2); }

/* The lake on the sea floor: water so salty it stays in a pool of its own, with a shore of mussels. */
DRAW["p-brine"] = {
    paint(g, p) {
        glow(g, 2, 6, 50, 20, "66,140,186", 0.4);
        // low hills behind
        g.fillStyle = "rgba(38,92,132,.75)"; g.fill(P("M-60 1 C-46 -4 -36 -5 -26 -3 C-16 -1 -8 -6 2 -6.6 C14 -7.4 22 -2 32 -3.4 C44 -5 52 -2 60 0 L60 8 L-60 8Z")); line(g, "M-60 1 C-46 -4 -36 -5 -26 -3 C-16 -1 -8 -6 2 -6.6 C14 -7.4 22 -2 32 -3.4 C44 -5 52 -2 60 0", "rgba(140,200,228,.35)", 0.3);
        floor(g, 1.6, 0.7, 31, "#1f5379", "#0a2340", "rgba(150,208,234,.4)");
        // the lip of the pool, then the brine: a second, stiller water
        const lip = P("M-37 11 C-36 5.6 -20 3.4 -2 3.2 C18 3 36 5.2 38.6 10.4 C41 16 22 20 2 20.4 C-18 20.8 -38 17.6 -37 11Z"), pool = P("M-33.6 10.8 C-32 6.6 -18 4.7 -2 4.5 C16 4.3 33 6.2 35 10.4 C37 14.8 20 18.2 2 18.6 C-16 19 -34.6 16 -33.6 10.8Z");
        lit(g, lip, lin(g, 0, 3, 0, 21, "#163f61", "#0b2743"), "rgba(166,216,238,.75)", 0, 0.45);
        g.save(); g.clip(pool); g.fillStyle = lin(g, 0, 4, 0, 19, "#8fc9de", "#4f93b6", "#1c5a80"); g.fillRect(-40, 3, 80, 18);
        glow(g, -8, 6.6, 26, 5, "214,242,250", 0.55); g.fillStyle = "rgba(9,40,66,.35)"; g.fill(P("M-34 9 C-30 5.6 -14 4.4 -2 4.3 C14 4.2 30 5 35 9 C26 6.4 10 5.6 -2 5.7 C-14 5.8 -28 7 -34 9Z")); g.restore();
        line(g, pool, "rgba(224,246,252,.55)", 0.3);
        // mussels packed along the shore, bigger as they come nearer
        const r = rnd(77); for (let i = 0; i < 250; i++) { const a = i / 250 * Math.PI * 2 + r() * 0.02, q = 1.01 + r() * 0.09 + Math.max(0, Math.sin(a)) * 0.03, x = 1 + Math.cos(a) * 35 * q, y = 11.6 + Math.sin(a) * 7.5 * q, s = 0.5 + (y - 3) * 0.045 + r() * 0.3; g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillStyle = ["#0b2a45", "#123a58", "#1b4c6c", "#0d3350"][i % 4]; g.beginPath(); g.ellipse(0, 0, s, s * 0.5, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(172,220,238,.5)"; g.lineWidth = 0.13; g.beginPath(); g.ellipse(0, 0, s, s * 0.5, 0, 3.3, 5.8); g.stroke(); g.restore(); }
        // tube worms, two clumps
        [[-41, 14, 1], [30, 21.4, 1.35], [35.4, 20.2, 1]].forEach(([x, y, k], n) => { const q = rnd(5 + n * 3); for (let i = 0; i < 15; i++) { const a = (i - 7) / 7, h = (6 + q() * 5) * k, ex = x + a * 5.4 * k + q() * 0.6, ey = y - h * (1 - Math.abs(a) * 0.35); line(g, `M${x + a * 2.2 * k} ${y + 0.5} Q${x + a * 2.6 * k + (q() - 0.5) * 2} ${y - h * 0.5} ${ex} ${ey}`, i % 3 ? "#5f93ac" : "#8fbfd2", 0.42 * k); line(g, `M${ex} ${ey} l${a * 0.4} -${0.9 * k}`, "#d5705f", 0.62 * k); } });
        [[-41, 14.6, 5], [32, 22, 8]].forEach(([x, y, w]) => { g.fillStyle = "#0e2f4c"; g.beginPath(); g.ellipse(x, y, w, w * 0.2, 0, 0, 7); g.fill(); });
        floor(g, 21.6, 0.9, 8, "#123a5a", "#06172c", "rgba(150,208,234,.3)");
        fade(g, p.top, p.bot, { side: 24, up: 2, down: 12 });
    },
    move(g, t, dark, low, still) {
        still(); if (low) return;
        // slow waves on the pool, and a thin mist lying on it
        g.lineWidth = 0.26; g.strokeStyle = "#e8faff"; for (let i = 0; i < 5; i++) { const k = (t * 0.045 + i / 5) % 1; g.globalAlpha = 0.34 * Math.sin(k * Math.PI); g.beginPath(); g.ellipse(-2 + i * 1.4, 10.2 + k * 1.2, 5 + k * 25, 1 + k * 5, 0, 0.3 + i, 3.6 + i); g.stroke(); }
        g.globalAlpha = 0.3; for (let i = 0; i < 3; i++) dot(g, Math.sin(t * 0.09 + i * 2.1) * 22, 7 + i * 2.4, 17, 2.2, "190,230,244"); g.globalAlpha = 1;
    }
};

/* A whale's skeleton on the sea floor, long after. Bone is the light thing here, so it is what you see first. */
DRAW["p-whale"] = {
    paint(g, p) {
        glow(g, 2, 2, 50, 26, "58,124,172", 0.42);
        floor(g, 8.4, 0.9, 41, "#1b4a70", "#0a213c", "rgba(150,208,234,.4)");
        const B = lin(g, 0, -20, 0, 16, "#d6e8ef", "#7fa6bd"), D = "#3f6d8c", E = "rgba(222,240,247,.9)", S = "rgba(20,56,86,.6)";
        const N = 10, rib = (i) => { const k = i / (N - 1), x = 14 - k * 33, h = 19 * Math.sin(Math.PI * (0.3 + k * 0.52)) * (1 - k * 0.22); return { x, h, y: -6.4 - Math.sin(k * 2.6) * 3.6 + k * 1.4 }; };
        // far ribs
        for (let i = 0; i < N; i++) { const { x, h, y } = rib(i); line(g, `M${x + 1.4} ${y} C${x + 6.4} ${y - 2.6} ${x + 8} ${y + h * 0.55} ${x + 3.4} ${y + h * 0.92}`, D, 0.95); }
        // backbone: blocks getting smaller toward the tail, which lies along the ground
        const spine = (k) => { const x = 18 - k * 64; const y = k < 0.56 ? -6.4 - Math.sin(k * 3.6) * 3.8 : -6.4 - Math.sin(0.56 * 3.6) * 3.8 + (k - 0.56) * (k - 0.56) * 92; return [x, Math.min(y, 10.4)]; };
        const M = 34; for (let i = M; i >= 0; i--) { const k = i / M, [x, y] = spine(k), [x2, y2] = spine(k + 0.01), a = Math.atan2(y2 - y, x2 - x), s = 2.05 * (1 - k * 0.68); g.save(); g.translate(x, y); g.rotate(a + Math.PI); if (k < 0.86) { g.fillStyle = "#6d97b0"; g.fill(P(`M${-s * 0.34} ${-s * 0.4} L${-s * 0.66} ${-s * 2.1} L${-s * 0.1} ${-s * 2.2} L${s * 0.3} ${-s * 0.4}Z`)); } lit(g, P(`M${-s * 0.5} ${-s * 0.56} L${s * 0.36} ${-s * 0.62} L${s * 0.44} ${s * 0.5} L${-s * 0.5} ${s * 0.56}Z`), lin(g, 0, -s, 0, s, "#b9d3df", "#5f8aa5"), "#eaf5f9", 0.1, 0.2); g.restore(); }
        // near ribs, tapering: a long curve filled between two edges
        for (let i = 0; i < N; i++) { const { x, h, y } = rib(i), e = 0.62; const p2 = P(`M${x - e} ${y} C${x - 7.4} ${y + 1} ${x - 8.4} ${y + h * 0.66} ${x - 2.2} ${y + h * 1.06} C${x - 6.6} ${y + h * 0.66} ${x - 5.6} ${y + 2} ${x + e} ${y + 0.6}Z`); g.save(); g.translate(0.5, 0.5); g.fillStyle = S; g.fill(p2); g.restore(); lit(g, p2, B, "#f1f9fb", 0.22, 0.12); }
        // skull and jaw
        lit(g, P("M17.2 3.4 C18.4 2.6 20.2 3 21.4 4.2 C29 8.4 38 9.6 46.6 7 C39.6 11.8 27.6 11.8 19.4 7.4 C17.2 6.2 16.4 4.4 17.2 3.4Z"), lin(g, 0, 4, 0, 15, "#a9c8d7", "#547f9a"), "#eaf5f9", 0.1, 0.35);
        lit(g, P("M15.6 -5 C15.4 -7.6 17.4 -9.4 20 -8.8 C21.8 -8.4 22.4 -7 24.2 -6.4 C31 -5 39.6 -.6 46.4 6.6 C40.4 3.4 33 1 27 .8 C26.2 2.2 24.4 2.8 22.8 2 C21.6 3.2 19 3 17.8 1.6 C16.2 .2 15.8 -2.6 15.6 -5Z"), lin(g, 16, -11, 36, 9, "#d9eaf0", "#7299b1"), "#f6fcfd", 0.35, 0.55);
        g.fillStyle = "rgba(10,38,64,.82)"; g.fill(P("M22.2 -.2 C22 -1.6 23.2 -2.4 24.8 -2 C25.8 -1.7 26 -.5 25.2 .3 C24.2 1.1 22.4 1 22.2 -.2Z")); line(g, "M24.6 -4.6 C31 -3.4 38 -.4 43.4 4 M26 -2.4 C31.6 -1.6 37 .6 41 3.2 M18.2 -6 C19.8 -4.8 20.2 -3 19.8 -.8", "rgba(28,68,98,.45)", 0.4);
        haze(g, lin(g, -50, 0, 6, 0, "rgba(20,64,102,.6)", "rgba(20,64,102,0)"));
        floor(g, 13, 1, 17, "#133a5b", "#06182e", "rgba(150,208,234,.32)");
        // white mats of microbes, and small life that moved in
        const r = rnd(12); for (let i = 0; i < 46; i++) { const x = -30 + r() * 66, y = 14 + r() * 5; g.fillStyle = `rgba(206,232,242,${0.1 + r() * 0.22})`; g.beginPath(); g.ellipse(x, y, 0.5 + r() * 1.7, 0.16 + r() * 0.26, 0, 0, 7); g.fill(); }
        anemone(g, 8, 14.2, 1.7, "#c97f79", "#f0b9a8"); anemone(g, 32.4, 15.2, 1.3, "#c97f79", "#f0b9a8"); anemone(g, -17, 14.8, 1.2, "#b9756f", "#e6ab9c");
        fade(g, p.top, p.bot, { side: 22, down: 13 });
    },
    move(g, t, dark, low, still) { still(); if (low) return; whips(g, t, FANS, "rgba(150,196,214,.7)", 0.3); g.globalAlpha = 0.5; for (let i = 0; i < 7; i++) { const a = (t * 0.05 + i * 0.41) % 1; dot(g, -30 + i * 10 + Math.sin(t * 0.3 + i) * 2, 8 - a * 24, 0.5, 0.5, "200,232,244"); } g.globalAlpha = 1; }
};

const FANS = [[-24, 15.4, 5], [-26, 15.6, 3.6], [39, 16, 5.4], [41, 16.3, 3.8]];

/* The Grand Canyon, floor to rim, as a pale line drawing: rim at the waves, river at 6,000 feet. */
DRAW["p-canyon"] = {
    paint(g, p) {
        glow(g, -1, -10, 26, 34, "104,164,204", 0.26);
        // Each wall steps back in cliffs and slopes like the real rock layers: [out from the river, up]. Cliffs are hatched
        // straight down, slopes are left open with a few lines of fallen rock. Three pairs of walls, the far ones closing in.
        const LAYERS = [[0, 0], [2.6, 9], [6.4, 11.4], [13.4, 13], [14.6, 21.6], [19, 24.4], [20, 29], [23.4, 31], [24.4, 35.4], [31, 39.6], [32, 48.6], [38, 51.4], [39, 62]];
        const wall = (side, s, dx, y0, seed) => { const r = rnd(seed); return LAYERS.map(([x, y]) => [side * (dx + x * s * (side < 0 ? 1.06 : 0.94) + (r() - 0.5) * 1.6), y0 - y * s * (1 + (r() - 0.5) * 0.05)]); };
        [[0.66, 1.4, -5.6, 0.16, 0.42, 0], [0.84, 2.2, -3, 0.24, 0.62, 1], [1, 4.4, 0, 0.36, 0.95, 2]].forEach(([s, dx, y0, a, b, n]) => [-1, 1].forEach((side) => {
            const w = wall(side, s, dx + (side < 0 ? 0.8 : 0), y0, 71 + n * 13 + side * 5), edge = w.map((q, i) => (i ? "L" : "M") + q[0].toFixed(2) + " " + q[1].toFixed(2)).join(" "), foot = n === 2 ? `L${side * 64} 20 L${side * 17} 20 Q${side * 9} 8 ${w[0]}` : `L${side * 64} ${y0 + 2}`, q = P(edge + ` L${side * 64} ${y0 - 66} ${foot}Z`);
            g.fillStyle = "rgba(6,20,42,.62)"; g.fill(q); g.fillStyle = lin(g, side * dx, 0, side * 46, 0, `rgba(${INK},${a * (side < 0 ? 0.75 : 1.25)})`, `rgba(${INK},${a * 0.45})`); g.fill(q);
            g.save(); g.clip(q); const r = rnd(5 + n * 7 + side);
            for (let i = 1; i < w.length; i++) { const [x0, ya] = w[i - 1], [x1, yb] = w[i], cliff = i % 2 === 1; // the ledge line, wandering a little as it runs back into the rock
                line(g, `M${x1} ${yb} C${x1 + side * 9} ${yb + 0.7} ${x1 + side * 16} ${yb - 0.7} ${x1 + side * 27} ${yb + 0.3} S${side * 58} ${yb - 0.4} ${side * 64} ${yb}`, `rgba(${INK},${(cliff ? 0.55 : 0.28) * b})`, cliff ? 0.28 : 0.18);
                if (cliff) for (let x = Math.abs(x1) + 0.8; x < 62; x += 0.9 + r() * 2.6) { const h = (ya - yb) * (0.35 + r() * 0.6), k = 1 - (x - Math.abs(x1)) / 60; line(g, `M${side * x} ${yb + 0.4} L${side * (x + (r() - 0.5) * 0.4)} ${yb + h}`, `rgba(${INK},${0.3 * b * k})`, 0.16); }
                else for (let j = 0; j < 9; j++) { const x = Math.abs(x0) + r() * 40, y = yb + (ya - yb) * r(); line(g, `M${side * x} ${y} l${-side * (0.8 + r())} ${0.5 + r() * 0.4}`, `rgba(${INK},${0.2 * b})`, 0.16); }
            } g.fillStyle = lin(g, 0, y0 - 15, 0, y0 + 2, "rgba(5,20,42,0)", "rgba(5,20,42,.5)"); g.fillRect(-70, y0 - 15, 140, 40); g.restore(); line(g, edge + (n === 2 ? ` M${w[0]} Q${side * 9} 8 ${side * 17} 20` : ""), `rgba(${INK},${b})`, 0.34);
        }));
        // the river, coming round the bend toward us
        const river = P("M.6 -5.6 C1.6 -4.8 1.4 -3.8 .2 -3 C-1.6 -1.8 -2.2 -.8 -1.2 .8 C.6 3 5.4 6 9.4 14 L-7.4 14 C-7 8.4 -4.2 5 -4 2 C-4 -.2 -2.6 -2 -.8 -3.2 C.2 -3.9 .6 -4.8 .1 -5.4Z"); g.fillStyle = lin(g, 0, -5, 0, 14, "rgba(206,234,248,.8)", "rgba(150,204,232,.2)"); g.fill(river); line(g, "M-2.4 .4 C-1.4 3.4 3 6.4 5 13 M-3 3.4 C-2 6.4 -1.6 8 -2 13", "rgba(236,248,255,.4)", 0.22);
        fade(g, p.top, p.bot, { side: 26, up: 38, down: 10 }); line(g, "M-20 0 L-32 0 M-32 -1.4 L-32 1.4 M20 0 L32 0 M32 -1.4 L32 1.4", `rgba(${INK},.9)`, 0.42);
    },
    move(g, t, dark, low, still) { still(); if (low) return; for (let i = 0; i < 4; i++) { const a = (t * 0.06 + i / 4) % 1; g.globalAlpha = Math.sin(a * Math.PI) * 0.5; dot(g, a < 0.4 ? 0.4 - a * 7 : -2.4 + (a - 0.4) * 6, -3 + a * 13, 1 + a * 2.4, 0.35 + a * 0.5, "240,250,255"); } g.globalAlpha = 1; }
};

/* The oldest whole ship ever found: Greek, about 400 BC, upright with its mast up and both steering oars in place. */
DRAW["p-greek"] = {
    paint(g, p) {
        glow(g, 0, -8, 46, 34, "56,120,170", 0.5);
        floor(g, 10.6, 0.8, 61, "#184468", "#0a203a", "rgba(140,200,228,.35)");
        const far = "rgba(22,60,92,1)", body = lin(g, 0, -8, 0, 16, "#2a5f84", "#0c2b48"), rim = "#a9d8ec";
        // mast and what is left of the ropes
        const mast = P("M-3.2 -2 L-2.4 -38 L-1 -38.4 L.4 -2Z"); line(g, "M-1.6 -37 L30 -6.6 M-1.6 -37 L-27 -9", "rgba(150,204,230,.3)", 0.16); line(g, "M-1.7 -30 C6 -24 12 -21 13 -14", "rgba(150,204,230,.25)", 0.16);
        lit(g, mast, lin(g, 0, -38, 0, 0, "#2b6188", "#143d5e"), rim, 0.42, 0.3); [-33, -25, -17].forEach((y) => line(g, `M-2.5 ${y} L-.7 ${y}`, "rgba(8,32,56,.6)", 0.5));
        // far side of the hull and the rowers' benches
        g.fillStyle = far; g.fill(P("M-30 -8.4 C-20 -4.4 14 -4.2 31 -9.4 L30 -3 L-27 -2Z")); line(g, "M-29.6 -8.2 C-20 -4.8 14 -4.6 30.6 -9.2", "rgba(140,200,228,.45)", 0.24);
        [-19, -14, -9, 6, 11, 16, 21].forEach((x) => { const y = -4.5 - Math.max(0, (x - 8) * 0.06); lit(g, P(`M${x} ${y} L${x + 2.2} ${y - 0.1} L${x + 1} ${y + 3.4} L${x - 1.4} ${y + 3.4}Z`), "#1d5075", "rgba(160,212,234,.8)", 0, 0.3); });
        // near side: round belly, stem post forward, the stern sweeping up and over
        const hull = P("M-28.6 -7 C-20 -1.6 14 -1.4 32.4 -8.4 C34 -9.6 34.4 -12 34.2 -14.6 L36.4 -15 C37 -10.6 36.4 -5.4 34 -.8 C30.4 6 24 12.8 13 14.8 L-13 15 C-23 13.4 -30 7.4 -33 .4 C-35.2 -5 -36.8 -10 -36 -15 C-35.4 -18.4 -32.4 -20.4 -29.4 -19.4 C-27.4 -18.6 -27.2 -16.4 -28.8 -15.8 C-31.6 -16.4 -33 -14.6 -32.4 -12 C-31.8 -9.8 -30.4 -8 -28.6 -7Z");
        lit(g, hull, body, rim, 0.3, 0.55); g.save(); g.clip(hull);
        ["M-33 -4 C-20 2.4 14 2.6 36 -5.4", "M-32 .4 C-20 6 14 6 34 -1.4", "M-29 5 C-18 9.4 12 9.4 30 4", "M-24 9.6 C-14 12.4 10 12.4 25 8.8"].forEach((d, i) => line(g, d, i ? "rgba(6,28,50,.5)" : "rgba(170,220,240,.4)", i ? 0.3 : 0.5));
        g.fillStyle = lin(g, 0, 4, 0, 15, "rgba(4,18,36,0)", "rgba(4,18,36,.6)"); g.fillRect(-40, 4, 80, 12); g.restore();
        // steering oars
        [[-25.4, -8.6, -37.4, 11.4], [-22, -7, -33.4, 12.6]].forEach(([a, b, c, d], i) => { line(g, `M${a} ${b} L${(a + c) / 2} ${(b + d) / 2}`, i ? "#79b2cd" : "#2a5f84", 0.7); lit(g, P(`M${(a + c) / 2 + 1} ${(b + d) / 2 - 0.8} L${c + 3.6} ${d + 0.8} L${c - 1} ${d - 1.2} L${(a + c) / 2 - 1.2} ${(b + d) / 2 - 1.6}Z`), i ? "#22557a" : "#153f60", rim, 0.2, 0.3); });
        floor(g, 14.4, 0.8, 27, "#123758", "#05152a", "rgba(140,200,228,.3)");
        lit(g, P("M20 17 L34 14.6 L34.6 15.6 L20.8 18.2Z"), "#1b4a6e", "#8fc4dc", 0.1, 0.3); // two storage jars, half in the silt
        [[-13, 20, -0.35], [-8.4, 21, 0.5]].forEach(([x, y, a]) => { g.save(); g.translate(x, y); g.rotate(a); line(g, "M-.9 -5 C-2.3 -4.8 -2.4 -3.4 -1.7 -2.6 M.9 -5 C2.3 -4.8 2.4 -3.4 1.7 -2.6", "#7fb6d0", 0.3); lit(g, P("M-.9 -5.8 L.9 -5.8 L.7 -4 C2.6 -3 2.6 -.6 1.6 1 L-1.6 1 C-2.6 -.6 -2.6 -3 -.7 -4Z"), "#1f5377", "#a9d8ec", 0.18, 0.2); g.restore(); });
        g.fillStyle = "#0d2c48"; g.beginPath(); g.ellipse(-11, 21.6, 6, 1.1, 0, 0, 7); g.fill();
        fade(g, p.top, p.bot, { side: 22, up: 3, down: 13 });
    },
    move(g, t, dark, low, still) { still(); if (low) return; g.globalAlpha = 0.12 + 0.05 * Math.sin(t * 0.4); dot(g, Math.sin(t * 0.12) * 14, -4, 22, 16, "150,206,234"); g.globalAlpha = 1; }
};

/* Endurance: Shackleton's ship, upright on the Weddell Sea floor, masts down across the deck. */
DRAW["p-endurance"] = {
    paint(g, p) {
        glow(g, 0, -6, 48, 30, "58,124,172", 0.5);
        floor(g, 11, 0.7, 71, "#1a486c", "#0a203a", "rgba(140,200,228,.35)");
        const rim = "#b4def0", wood = lin(g, 0, -10, 0, 16, "#2d6389", "#0b2844"), dk = "#143f61", rope = "rgba(150,204,230,.34)";
        // far rail
        g.fillStyle = "#0f3452"; g.fill(P("M-40 -9.6 C-24 -6.4 12 -6.6 38 -12 L38 -7 L-40 -4Z"));
        // deck houses and the wheel
        lit(g, P("M-33 -6.4 L-33 -11.4 L-22 -11 L-22 -5.8Z"), dk, rim, 0.2, 0.45); lit(g, P("M-8 -5.8 L-8 -10.4 L4.4 -10.6 L4.4 -6Z"), dk, rim, 0.2, 0.45); g.fillStyle = "rgba(5,22,40,.8)"; [-31, -28.4, -25.8].forEach((x) => g.fillRect(x, -9.6, 1.4, 1.5)); [-5.6, -1.8, 2].forEach((x) => g.fillRect(x, -9, 1.3, 1.4)); line(g, "M-36.8 -8 m-1.8 0 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0 M-36.8 -10.6 L-36.8 -5.4 M-39.4 -8 L-34.2 -8", "#7fb6d0", 0.3);
        // the masts: stumps standing, the long spars fallen aft in a tangle of rope
        const spar = (x, y, x2, y2, w, c = "#2a5f84") => { const a = Math.atan2(y2 - y, x2 - x), l = Math.hypot(x2 - x, y2 - y); g.save(); g.translate(x, y); g.rotate(a); lit(g, P(`M0 ${-w / 2} L${l} ${-w * 0.3} L${l} ${w * 0.3} L0 ${w / 2}Z`), c, rim, 0.1, w * 0.3); g.restore(); };
        ["M23 -22 C16 -18 8 -20 -2 -11", "M23 -20 C20 -14 14 -12 10 -8", "M-13 -19 C-20 -14 -26 -15 -32 -10", "M-13 -17 C-6 -12 -2 -14 6 -9", "M21 -17 C28 -14 33 -14 37 -11.4", "M-30 -16 C-34 -13 -38 -13 -40 -9"].forEach((d) => line(g, d, rope, 0.18));
        spar(19.4, -6.4, 22.6, -24, 1.5); spar(-15, -5, -13, -20.4, 1.4); spar(-30, -6, -29.4, -17, 1.1);
        spar(23, -21, -5, -9, 1.2, "#235477"); spar(17, -18.6, 9, -7, 0.7, "#235477"); spar(-12.6, -18.6, -35, -8.4, 1.1, "#235477"); spar(-2, -15.4, -9, -5, 0.7, "#235477"); spar(26, -11.4, 13, -13.6, 0.7, "#235477");
        // the hull, bow to the right
        const hull = P("M-42 -11.4 C-39 -8.6 -30 -6 -14 -5.2 C6 -4.4 24 -6.6 38.6 -13 L42.8 -14.4 C41.4 -8 39.8 -1 35.4 7.4 C33.4 11.4 31.4 13.6 27 14.8 L-28 15 C-33 13.6 -35.6 9 -36.8 4 C-38 -1 -41 -5 -42.4 -8Z");
        lit(g, hull, wood, rim, 0.25, 0.6); g.save(); g.clip(hull); [-1, 2.4, 5.8, 9.2, 12.4].forEach((y, i) => line(g, `M-42 ${y - 6.6} C-30 ${y - 2.4} -14 ${y - 1.4} 0 ${y - 1} C18 ${y - 1} 32 ${y - 4.6} 44 ${y - 9.6}`, i ? "rgba(6,26,46,.42)" : "rgba(178,224,242,.42)", i ? 0.28 : 0.6));
        g.fillStyle = lin(g, 0, 2, 0, 15, "rgba(4,18,36,0)", "rgba(4,18,36,.62)"); g.fillRect(-50, 2, 100, 14); g.fillStyle = lin(g, -44, 0, -20, 0, "rgba(6,24,44,.5)", "rgba(6,24,44,0)"); g.fillRect(-50, -20, 30, 40); g.restore();
        // rail posts, broken in places; the stump of the bowsprit
        for (let x = -38; x < 38; x += 2.5) { if ((x > -8 && x < 1) || (x > 12 && x < 17)) continue; const y = x < -14 ? -5.2 - (x + 14) * (x + 14) * 0.0068 : -5.1 - Math.max(0, x - 4) * Math.max(0, x - 4) * 0.0064; line(g, `M${x} ${y + 0.2} L${x + 0.1} ${y - 2.4}`, "rgba(150,208,232,.75)", 0.26); }
        line(g, "M-38 -11 C-30 -8.6 -20 -7.7 -9 -7.4 M2 -7.4 C6 -7.5 9 -7.7 11.6 -8 M17.4 -9 C25 -10.4 32 -12.6 38 -15", "rgba(170,220,240,.75)", 0.3); spar(38.4, -12.4, 47.4, -17.4, 1.2);
        // white anemones and stars that live on her now
        const r = rnd(55); for (let i = 0; i < 26; i++) { const x = -36 + r() * 72, y = -4.4 + r() * 3 - (x > 20 ? (x - 20) * 0.3 : 0) - (x < -28 ? -(x + 28) * -0.2 : 0); g.fillStyle = `rgba(226,242,248,${0.4 + r() * 0.4})`; g.beginPath(); g.arc(x, y, 0.26 + r() * 0.3, 0, 7); g.fill(); }
        haze(g, lin(g, -50, 0, 50, 0, "rgba(16,56,92,.5)", "rgba(16,56,92,0)"));
        floor(g, 14.2, 0.7, 47, "#133a5a", "#05162b", "rgba(140,200,228,.3)");
        [[-19, 17.6], [22, 18.2]].forEach(([x, y]) => anemone(g, x, y, 1.6, "#bcd6e2", "#eef7fa")); lit(g, P("M-6 17.4 L12 15.8 L12.2 16.6 L-5.6 18.4Z"), "#1b4a6e", "#8fc4dc", 0.1, 0.25);
        fade(g, p.top, p.bot, { side: 20, up: 4, down: 13 });
    },
    move(g, t, dark, low, still) { still(); if (low) return; g.globalAlpha = 0.13 + 0.04 * Math.sin(t * 0.5); dot(g, 6 + Math.sin(t * 0.1) * 20, -3, 20, 15, "160,214,238"); g.globalAlpha = 1;  }
};

/* Titanic: the bow, seen from ahead of the port side, as it rests. Dark and still. */
DRAW["p-titanic"] = {
    paint(g, p) {
        glow(g, 14, -6, 58, 36, "52,114,160", 0.5);
        floor(g, 13.4, 0.8, 83, "#184466", "#0a2039", "rgba(134,194,222,.32)");
        const rim = "#b2dcee", side = lin(g, 0, -24, 0, 20, "#27587b", "#0d2c49");
        // what is left of the bridge and boat deck, far back, sinking into the haze
        g.fillStyle = lin(g, 0, -30, 0, -12, "#1d4a6c", "#12385a"); g.fill(P("M-60 -15 L-60 -26 L-47 -26.6 L-46 -29 L-36 -29.4 L-35.4 -26.6 L-24 -26 L-23.4 -23.6 L-17 -23.2 L-15.6 -12Z")); line(g, "M-60 -26 L-47 -26.6 L-46 -29 L-36 -29.4 L-35.4 -26.6 L-24 -26 L-23.4 -23.6 L-17 -23.2 M-60 -21.6 L-18 -19.4 M-60 -18 L-17 -16", "rgba(150,204,228,.4)", 0.26);
        for (let x = -56; x < -20; x += 3.1) { g.fillStyle = "rgba(7,26,46,.75)"; g.fillRect(x, -24.8 + (x + 56) * 0.05, 1.5, 1.7); g.fillRect(x, -20.8 + (x + 56) * 0.05, 1.5, 1.7); }
        // the foremast, fallen back against the bridge
        g.save(); g.translate(8.6, -13.6); g.rotate(-2.76); lit(g, P("M0 -.8 L33 -.35 L33 .35 L0 .8Z"), "#2a5c80", rim, 0.1, -0.3); g.restore(); line(g, "M-22 -25.4 C-12 -20 -2 -22 14 -17 M-22 -25.4 C-20 -20 -18 -18 -16.6 -14", "rgba(150,204,230,.26)", 0.16);
        // the far bulwark behind the prow, and the fore deck
        lit(g, P("M31.6 -22.4 C33.4 -21.8 35.4 -21 37 -20 C33.8 -8 31 6 30.6 20 L27.6 20 C26.8 8 28.4 -8 31.6 -22.4Z"), lin(g, 0, -22, 0, 18, "#1b4c6e", "#0a243d"), "rgba(170,220,240,.6)", 0, 0.45);
        // windlass, bollards, the small crane on the fore deck
        lit(g, P("M19 -15.4 C19 -17.6 20.4 -18.4 21.6 -18.2 C23 -18 23.6 -17 23.4 -15.8Z"), "#1a4a6c", rim, 0.15, 0.3); lit(g, P("M26 -17.4 L26.2 -19.4 L27.8 -19.8 L28 -18Z"), "#1a4a6c", rim, 0.15, 0.3); line(g, "M15 -14.8 L15.4 -20.6 L19.6 -22", "#6fa9c6", 0.42);
        // the long side of the hull: one plane, lit from ahead, falling away into the dark
        const hull = P("M31.6 -22.4 C24 -18.6 16 -15.6 9 -14.4 L8.4 -11.6 L-7 -10.4 L-7.4 -13 L-60 -14 L-60 20 L27.6 20 C26.8 8 28.4 -8 31.6 -22.4Z");
        lit(g, hull, side, rim, 0, 0.5); g.save(); g.clip(hull);
        [["M31 -17.6 C20 -12.4 6 -9.2 -8 -8.2 L-60 -9", 0.34, 0.24], ["M29.4 -9.4 C18 -5.4 4 -3.6 -10 -3.2 L-60 -4", 0.2, 0.2], ["M28.6 -1.6 C16 1.4 2 2.4 -10 2.4 L-60 1.4", 0.16, 0.2]].forEach(([d, a, w]) => line(g, d, `rgba(170,220,240,${a})`, w));
        // portholes: dark, and only dark
        for (let i = 0; i < 26; i++) { const x = 25 - i * 2.9, k = Math.max(0, x + 8) / 34; g.fillStyle = "rgba(4,18,34,.85)"; g.beginPath(); g.ellipse(x, -5.8 - k * k * 5.8, 0.36, 0.42, 0, 0, 7); g.fill(); if (i % 2) { g.beginPath(); g.ellipse(x - 0.8, -0.9 - k * k * 3.6, 0.36, 0.42, 0, 0, 7); g.fill(); } }
        // rust hanging in long threads
        const r = rnd(19); for (let i = 0; i < 90; i++) { const x = 30 - r() * 74, k = Math.max(0, x + 8) / 39, y = -12 - k * k * 9.6 + r() * 14, l = 1.4 + r() * 6; line(g, `M${x} ${y} C${x + 0.1} ${y + l * 0.4} ${x - 0.3} ${y + l * 0.7} ${x - 0.1 - k * 0.3} ${y + l}`, r() > 0.45 ? `rgba(146,96,74,${0.2 + r() * 0.26})` : `rgba(5,22,40,${0.2 + r() * 0.24})`, 0.28 + r() * 0.5); }
        g.fillStyle = lin(g, 0, 0, 0, 18, "rgba(4,17,34,0)", "rgba(4,17,34,.7)"); g.fillRect(-60, 0, 100, 20); g.fillStyle = lin(g, -60, 0, 12, 0, "rgba(3,12,28,.86)", "rgba(3,12,28,0)"); g.fillRect(-60, -30, 74, 60); g.restore();
        // the stem, catching the most light, and the anchor still in its place
        line(g, "M31.6 -22.4 C28.4 -8 26.8 8 27.6 20", "rgba(214,240,250,.85)", 0.42); g.fillStyle = "rgba(4,18,34,.8)"; g.beginPath(); g.ellipse(24.6, -11.4, 1.1, 0.8, -0.3, 0, 7); g.fill(); line(g, "M24.4 -11.2 L23.6 -6.8 M21.8 -8 C22 -6.2 24.4 -5.6 25.6 -7.2", "#8dc0d6", 0.55);
        // the bow rail
        const rail = (n, x0, y0, x1, y1, bow, a) => { let top = ""; for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * bow; if (!(a > 0.6 && i === n - 3)) line(g, `M${x} ${y} L${x + 0.1} ${y - 2.9}`, `rgba(186,228,244,${a})`, 0.22); top += (i ? "L" : "M") + (x + 0.1) + " " + (y - 2.9) + " "; } line(g, top, `rgba(200,236,248,${a})`, 0.26); g.save(); g.translate(0, 1.4); line(g, top, `rgba(186,228,244,${a * 0.7})`, 0.18); g.restore(); };
        rail(4, 32, -22.3, 36.6, -20.2, 0, 0.45); rail(10, 31.4, -22.3, 10.6, -14.6, 1, 0.85);
        // the mound the bow pushed up, then the floor in front of it
        const mound = "M-6 18 C6 16.6 16 13.4 25 12.4 C31 11.8 36 13 41 15.2 C45 16.8 50 18 58 18"; g.fillStyle = lin(g, 0, 12, 0, 20, "#1c4b6e", "#123757"); g.fill(P(mound + " L58 26 L-6 26Z")); line(g, mound, "rgba(160,212,234,.45)", 0.3);
        floor(g, 17, 0.9, 29, "#143b5a", "#05162a", "rgba(140,200,228,.32)");
        fade(g, p.top, p.bot, { side: 22, up: 2, down: 14 });
    },
    move(g, t, dark, low, still) { still(); if (low) return; g.globalAlpha = 0.11 + 0.03 * Math.sin(t * 0.35); dot(g, 18 + Math.sin(t * 0.09) * 9, -8, 24, 20, "168,216,238"); g.globalAlpha = 0.35; for (let i = 0; i < 8; i++) { const a = (t * 0.025 + i * 0.37) % 1; dot(g, -20 + i * 8.6 + Math.sin(t * 0.2 + i * 2) * 2, -26 + a * 40, 0.42, 0.42, "196,228,242"); } g.globalAlpha = 1; }
};

/* One of the F-1 engines that lifted Apollo 11, lying in the silt with its open end toward us. */
DRAW["p-rocket"] = {
    paint(g, p) {
        glow(g, 2, 0, 46, 32, "62,128,174", 0.55);
        floor(g, 13, 1.1, 91, "#1b4a6e", "#0a203a", "rgba(140,200,228,.35)");
        g.save(); g.translate(0, 2); g.rotate(-0.3); const rim = "#d3edf7", dk = "#123a59"; // from here the engine points right: open end at x = -20, dome at x = 36
        // pump on its brackets along the top, then dome, collar, chamber
        g.fillStyle = "#1a4a6c"; g.fill(P("M14 -13 L17 -13 L18.6 -6 L13 -5Z M22 -13 L25 -13 L26 -7 L21 -7Z")); line(g, "M14 -11.4 L13 -5 M22 -12 L21 -7", "rgba(170,220,240,.6)", 0.3);
        lit(g, P("M30 -9 C35 -11 36 -17 31.6 -19.4 L29 -17 C31 -15 30.6 -12.6 27.4 -11.4Z"), "#1d5075", rim, 0.1, 0.4); lit(g, P("M13 -20 C13 -22 14 -23 16 -23 L29 -21.6 C31.4 -21.2 32 -19.6 31.8 -17.6 L31 -12.4 L13 -10.6Z"), lin(g, 0, -23, 0, -10, "#3a7499", "#143f5f"), rim, 0.1, 0.55); line(g, "M17.4 -22.6 L17 -11 M22 -22.2 L21.6 -11.4 M27 -21.6 L26.4 -11.8", "rgba(6,28,50,.45)", 0.5);
        lit(g, P("M27 -8.4 C35.4 -8 38.6 -4.4 38.6 0 C38.6 4.6 35.4 8 27 8.4Z"), lin(g, 0, -9, 0, 9, "#4a86a8", "#103350"), rim, 0.1, 0.6); lit(g, P("M24.4 -10 L27.8 -10 L27.8 10 L24.4 10Z"), lin(g, 0, -10, 0, 10, "#5b98b8", "#123a59"), rim, 0.1, 0.5);
        lit(g, P("M11 -6.4 C14 -7.4 18 -8.6 24.6 -8.6 L24.6 8.6 C18 8.6 14 7.4 11 6.4Z"), lin(g, 0, -9, 0, 9, "#4a86a8", "#0e2f4b"), rim, 0.1, 0.5);
        // the bell: hundreds of thin tubes, held by hoops
        const bell = P("M12 -6.4 C6 -7 -4 -13 -20 -21 C-29 -17 -29 17 -20 21 C-4 13 6 7 12 6.4Z"); lit(g, bell, lin(g, 0, -20, 0, 20, [0, "#5e9cbc"], [0.3, "#2c658a"], [0.7, "#123a59"], [1, "#0a2540"]), rim, 0.1, 0.8);
        g.save(); g.clip(bell); for (let i = -14; i <= 14; i++) { const k = Math.sin(i / 14 * 1.5); line(g, `M12 ${k * 6.4} C5 ${k * 7.4} -4 ${k * 13} -20 ${k * 21}`, i % 2 ? "rgba(6,28,50,.32)" : "rgba(176,224,242,.12)", 0.3); }
        [[7, 7], [1.6, 9.4], [-4.4, 12.8], [-10.4, 16], [-16, 19]].forEach(([x, h]) => { line(g, `M${x} ${-h - 1} C${x - h * 0.4} ${-h * 0.5} ${x - h * 0.4} ${h * 0.5} ${x} ${h + 1}`, "rgba(6,28,50,.5)", 1.1); line(g, `M${x - 0.5} ${-h - 1} C${x - 0.5 - h * 0.4} ${-h * 0.5} ${x - 0.5 - h * 0.4} ${h * 0.5} ${x - 0.5} ${h + 1}`, "rgba(188,230,246,.4)", 0.32); }); g.restore();
        // looking in: the tubes run back to a dark throat
        const mouth = new Path2D(); mouth.ellipse(-20, 0, 9.4, 21, 0, 0, 7); lit(g, mouth, lin(g, 0, -21, 0, 21, "#071c31", "#153f5f"), "#04111f", 0.5, 0.9); g.save(); g.clip(mouth); glow(g, -18, 13, 10, 12, "96,156,188", 0.32);
        for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283; line(g, `M${-20 + Math.cos(a) * 9.4} ${Math.sin(a) * 21} L${-14.6 + Math.cos(a) * 2.2} ${Math.sin(a) * 5}`, `rgba(150,204,228,${0.1 + 0.16 * Math.max(0, Math.sin(a))})`, 0.24); } [[0.72, -18.6], [0.48, -17]].forEach(([k, x]) => { g.strokeStyle = "rgba(4,16,30,.55)"; g.lineWidth = 0.6; g.beginPath(); g.ellipse(x, 0, 9.4 * k, 21 * k, 0, 0, 7); g.stroke(); }); g.fillStyle = "#020a14"; g.beginPath(); g.ellipse(-14.6, 0, 2.3, 5.2, 0, 0, 7); g.fill(); g.restore();
        g.strokeStyle = "#cfeaf5"; g.lineWidth = 0.62; g.beginPath(); g.ellipse(-20, 0, 9.4, 21, 0, 2.2, 5.6); g.stroke(); g.strokeStyle = "rgba(150,204,228,.6)"; g.lineWidth = 0.5; g.beginPath(); g.ellipse(-20, 0, 9.4, 21, 0, 5.9, 8.1); g.stroke();
        g.restore();
        haze(g, lin(g, 0, 2, 0, 26, "rgba(8,30,54,0)", "rgba(8,30,54,.7)"));
        const m = "M-60 19 C-46 17 -38 17.4 -28 19 C-16 20.8 -8 18.8 2 16.6 C12 14.6 22 13.4 32 15 C42 16.6 50 17.6 60 17"; g.fillStyle = lin(g, 0, 14, 0, 34, "#184668", "#05162b"); g.fill(P(m + " L60 40 L-60 40Z")); line(g, m, "rgba(156,210,232,.42)", 0.35);
        ["M33 20.6 L41 18.4 L43 20.8 L35 23.2Z", "M-40 23 L-33 21.6 L-31 23.8 L-37 25.6Z", "M10 24.6 L17 23 L18 24.6 L11.4 26.4Z"].forEach((d) => lit(g, P(d), "#1d4f73", "#a4d5ea", 0.2, 0.5)); line(g, "M-14 26 C-8 23.6 -2 24.8 3 27.6", "#2a6087", 0.9); line(g, "M-14 25.7 C-8 23.3 -2 24.5 3 27.3", "rgba(170,220,240,.5)", 0.25);
        fade(g, p.top, p.bot, { side: 24, up: 4, down: 14 });
    },
    move(g, t, dark, low, still) { still(); if (low) return; const a = Math.sin((t * 0.16 % 1) * Math.PI); g.globalAlpha = 0.24 * a; dot(g, -14 + (t * 0.16 % 1) * 38, -8 - (t * 0.16 % 1) * 9, 5, 5, "224,244,252"); for (let i = 0; i < 6; i++) { const q = (t * 0.03 + i * 0.29) % 1; g.globalAlpha = 0.4 * Math.sin(q * Math.PI); dot(g, -30 + i * 12 + Math.sin(t * 0.25 + i) * 2, -22 + q * 40, 0.6, 0.6, "196,228,242"); } g.globalAlpha = 1; }
};

/* Black smokers of the Beebe field, the deepest vents known. The dark smoke is minerals meeting cold water. */
// each: x, height of the mouth, size
const VENT = [[-19, -25, 1.15], [1, -36, 1.4], [19.5, -20, 1], [31, -10, 0.7]];
let puff = null, fumes = null, fg = null, puffed = -9;
function puffs() { // one billow: a soft dark body with lit lumps on its upper left
    const s = document.createElement("canvas"); s.width = s.height = 128; const c = s.getContext("2d"), r = rnd(3); c.setTransform(64, 0, 0, 64, 64, 64); glow(c, 0, 0, 0.98, 0.98, "34,58,84", 1); glow(c, 0, 0, 0.7, 0.7, "44,70,96", 0.9);
    for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.16 + i * 0.045, x = Math.cos(a) * q, y = Math.sin(a) * q; glow(c, x - 0.04, y - 0.05, 0.26 + r() * 0.12, 0.24 + r() * 0.12, "112,146,172", 0.34); glow(c, x + 0.1, y + 0.13, 0.22, 0.2, "14,30,50", 0.4); } return s;
}
DRAW["p-vents"] = {
    paint(g, p) {
        glow(g, 0, -6, 48, 34, "56,116,160", 0.42); glow(g, 0, -22, 34, 24, "255,150,84", 0.1);
        floor(g, 12, 1.2, 37, "#17405f", "#091d35", "rgba(140,196,222,.3)");
        const rock = (x, top, w, seed, a, b, rim) => { const r = rnd(seed), n = 11, L = [], R = []; for (let i = 0; i <= n; i++) { const k = i / n, y = top + (15 - top) * k, q = w * (0.75 + k * k * 4.4), f = i % 3 === 1 ? 1.32 : i % 3 === 2 ? 0.94 : 1; L.push([x - q * f - r() * w * 0.5, y + r() * 1.2]); R.push([x + q * f + r() * w * 0.5, y + r() * 1.2]); } let d = `M${L[0]}`; for (let i = 1; i <= n; i++) d += ` Q${L[i - 1][0] - w * 0.2} ${(L[i - 1][1] + L[i][1]) / 2} ${L[i]}`; d += ` L${R[n]}`; for (let i = n - 1; i >= 0; i--) d += ` Q${R[i][0] + w * 0.24} ${(R[i][1] + R[i + 1][1]) / 2} ${R[i]}`; const q = P(d + "Z"); lit(g, q, lin(g, 0, top, 0, 15, a, b), rim, w * 0.18, 0.35); g.save(); g.clip(q);
            for (let i = 0; i < 16; i++) { const k = r(), y = top + 2 + (12 - top) * k, z = x + (r() - 0.5) * w * (1.6 + k * 6); g.fillStyle = r() > 0.5 ? "rgba(4,18,34,.36)" : "rgba(158,206,226,.13)"; g.beginPath(); g.ellipse(z, y, w * (0.3 + r() * 0.6), 0.4 + r() * 1.3, 0.3, 0, 7); g.fill(); } glow(g, x, top, w * 2.6, 7, "255,158,92", 0.8); g.restore(); };
        [[-34, -6, 0.9, 3], [11, -10, 0.8, 9], [42, -2, 0.7, 5]].forEach(([x, y, w, s]) => rock(x, y, w, s, "#1a4766", "#143a57", "rgba(120,180,206,.5)"));
        VENT.forEach(([x, y, w], i) => rock(x, y, w * 1.5, 13 + i * 7, "#2a5a78", "#0c2a45", "#a9d2e4"));
        // pale shrimp crowding the warm rock
        const r = rnd(101); VENT.forEach(([x, y, w]) => { for (let i = 0; i < 46; i++) { const k = 0.16 + r() * 0.76, yy = y + (14 - y) * k, z = x + (r() + r() + r() - 1.5) * 0.7 * w * 1.5 * (1.3 + k * k * 7); g.fillStyle = `rgba(244,226,214,${0.35 + r() * 0.5})`; g.beginPath(); g.ellipse(z, yy, 0.36, 0.14, r() * 3, 0, 7); g.fill(); } });
        floor(g, 14.6, 1.1, 53, "#113552", "#05152a", "rgba(140,196,222,.28)");
        for (let i = 0; i < 40; i++) { const x = -40 + r() * 80, y = 17 + r() * 7; g.fillStyle = `rgba(190,220,232,${0.08 + r() * 0.16})`; g.beginPath(); g.ellipse(x, y, 0.5 + r() * 1.3, 0.2 + r() * 0.24, 0, 0, 7); g.fill(); }
        fade(g, p.art, p.bot, { side: 20, up: 0, down: 13 });
    },
    move(g, t, dark, low, still) {
        // smoke is soft and slow, so it is worked out on a small canvas about 20 times a second and drawn large once
        if (!fumes) { const big = puffs(); puff = document.createElement("canvas"); puff.width = puff.height = 40; puff.getContext("2d").drawImage(big, 0, 0, 40, 40); fumes = document.createElement("canvas"); fumes.width = 200; fumes.height = 176; fg = fumes.getContext("2d"); }
        const n = low ? 7 : 11; if (t < puffed || t - puffed > 0.045) { puffed = t; fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalAlpha = 1; fg.clearRect(0, 0, 200, 176);
        for (let v = 0; v < VENT.length; v++) { const [x, y, w] = VENT[v]; for (let i = 0; i < n; i++) { const a = (t * 0.09 * (1.1 - v * 0.06) + i / n + v * 0.31) % 1, q = w * (2.1 + a * 7.4) * 2, r = i * 2.1 + t * 0.12 * (i % 2 ? 1 : -1), c = Math.cos(r) * q / 20, d = Math.sin(r) * q / 20; fg.globalAlpha = Math.min(1, a * 14) * (1 - a) * 0.92; fg.setTransform(c, d, -d, c, 100 + (x + Math.sin(a * 5 - t * 0.35 + v) * a * 3.4 + a * a * 7) * 2, 176 + (y - 0.8 - a * 30 * (0.7 + w * 0.3)) * 2); fg.drawImage(puff, -20, -20); } } }
        g.drawImage(fumes, -50, -88, 100, 88);
        g.globalAlpha = 1; still();
        for (let v = 0; v < VENT.length; v++) { const [x, y, w] = VENT[v]; g.globalAlpha = (0.5 + 0.12 * Math.sin(t * 2.3 + v * 1.7)) * (0.55 + 0.45 * dark); dot(g, x, y + 0.2, w * 4.4, w * 4, "255,150,84"); } g.globalAlpha = 1;
    }
};

/* A plain of metal lumps, out to where the light stops. */
const SPONGE = [[25, 13.6, 23], [31, 11, 14], [-33, 6.4, 9]];
DRAW["p-nodules"] = {
    paint(g, p) {
        glow(g, 4, 2, 52, 26, "56,120,166", 0.46);
        g.fillStyle = "rgba(26,72,106,.7)"; g.fill(P("M-60 -7 C-40 -9.6 -24 -9 -8 -7.6 C10 -6 22 -10.4 38 -9.8 C48 -9.4 54 -8 60 -7.6 L60 4 L-60 4Z"));
        floor(g, -5.6, 0.4, 7, "#1f5379", "#071a31", "rgba(150,208,234,.4)");
        // nearer means lower, bigger, darker and further apart; painted back to front
        const r = rnd(2024), N = 210, L = []; for (let i = 0; i < N; i++) { const k = Math.pow((i + r()) / N, 1.7); L.push([(r() - 0.5) * 116, -4.4 + k * 36, 0.35 + k * 4.6 * (0.6 + r() * 0.7), r(), k]); }
        L.forEach(([x, y, s, q, k]) => { g.fillStyle = `rgba(3,15,30,${0.3 + k * 0.25})`; g.beginPath(); g.ellipse(x + s * 0.22, y + s * 0.3, s * 1.06, s * 0.36, 0, 0, 7); g.fill();
            const a = q * 6, b = s * (0.58 + q * 0.14), d = P(`M${x - s} ${y} C${x - s * 1.02} ${y - b * (1 + q * 0.3)} ${x - s * 0.3} ${y - b * 1.5} ${x + s * 0.24 * Math.cos(a)} ${y - b * 1.36} C${x + s * 0.7} ${y - b * 1.3} ${x + s * 1.08} ${y - b * (0.7 + q * 0.4)} ${x + s} ${y - b * 0.05} C${x + s * 0.8} ${y + b * 0.5} ${x - s * 0.8} ${y + b * 0.55} ${x - s} ${y}Z`);
            lit(g, d, lin(g, 0, y - b * 1.4, 0, y + b * 0.4, k > 0.3 ? "#2c4a5f" : "#2c5975", k > 0.3 ? "#0a1a2b" : "#123049"), `rgba(176,216,234,${0.95 - k * 0.15})`, s * 0.05, s * 0.09 + 0.03);
            if (s > 1.5) { g.save(); g.clip(d); for (let j = 0; j < 7; j++) { g.fillStyle = j % 2 ? "rgba(168,206,224,.13)" : "rgba(3,12,24,.32)"; g.beginPath(); g.ellipse(x + (r() - 0.5) * s * 1.5, y - b * (0.1 + r() * 0.9), s * 0.13, s * 0.09, 0, 0, 7); g.fill(); } g.restore(); } });
        // a brittle star
        g.save(); g.translate(-23, 15.4); g.scale(1, 0.5); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; line(g, `M0 0 Q${Math.cos(a + 0.35) * 2.6} ${Math.sin(a + 0.35) * 2.6} ${Math.cos(a) * 5} ${Math.sin(a) * 5}`, "#d9a08c", 0.5); } g.fillStyle = "#edc0ad"; g.beginPath(); g.arc(0, 0, 0.9, 0, 7); g.fill(); g.restore();
        fade(g, p.top, p.bot, { side: 24, up: 4, down: 14 });
    },
    move(g, t, dark, low, still) {
        still(); const s = low ? 0 : Math.sin(t * 0.45);
        // glass sponges on thin stalks, leaning with the slow current
        for (let i = 0; i < 3; i++) { const x = SPONGE[i][0], y = SPONGE[i][1], h = SPONGE[i][2], k = h / 23, b = s * 0.9 * k + 1.2 * k, tx = x + b * 1.7, ty = y - h; g.strokeStyle = "rgba(150,190,210,.85)"; g.lineWidth = 0.36 * k + 0.1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * 0.5, tx, ty + 1.8 * k); g.stroke();
            g.save(); g.translate(tx, ty); g.rotate(b * 0.07); g.scale(k, k); g.fillStyle = "rgba(150,190,210,.86)"; g.beginPath(); g.moveTo(-0.5, 3); g.bezierCurveTo(-3.6, 1.4, -4, -3.4, -2.8, -5.8); g.bezierCurveTo(-1.4, -5, 1.4, -5, 2.8, -5.8); g.bezierCurveTo(4, -3.4, 3.6, 1.4, 0.5, 3); g.fill(); g.fillStyle = "rgba(92,142,170,.75)"; g.beginPath(); g.moveTo(0.4, 2.8); g.bezierCurveTo(3.2, 1.2, 3.8, -3.2, 2.7, -5.6); g.bezierCurveTo(1.6, -5, 1, -2, 0.4, 2.8); g.fill(); g.strokeStyle = "rgba(24,64,94,.6)"; g.lineWidth = 0.2; g.beginPath(); for (let q = -2; q < 3; q++) { g.moveTo(q * 0.16, 2.8); g.quadraticCurveTo(q * 1.7, -1, q * 1.2, -5.2); } for (let q = 0; q < 4; q++) { g.moveTo(-3.2 + (q === 3 ? 1.2 : 0), -3.6 + q * 1.7); g.quadraticCurveTo(0, -2.9 + q * 1.7, 3.2 - (q === 3 ? 1.2 : 0), -3.6 + q * 1.7); } g.stroke(); g.strokeStyle = "rgba(226,244,250,.9)"; g.lineWidth = 0.28; g.beginPath(); g.moveTo(-0.5, 3); g.bezierCurveTo(-3.6, 1.4, -4, -3.4, -2.8, -5.8); g.stroke(); g.fillStyle = "rgba(14,44,70,.9)"; g.beginPath(); g.ellipse(0, -5.6, 2.75, 0.75, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
    }
};

/* USS Samuel B. Roberts: a war grave. Two dark pieces on a slope, still, seen from a distance. */
DRAW["p-roberts"] = {
    paint(g, p) {
        glow(g, -2, -8, 54, 30, "52,108,150", 0.46); const rim = "rgba(158,206,228,.85)", body = lin(g, 0, -16, 0, 14, "#1f4c6e", "#0a2540"), dk = "#12395a", th = "rgba(150,200,224,.55)";
        g.fillStyle = "rgba(20,58,90,.7)"; g.fill(P("M-60 5 C-40 3 -20 6 0 6.6 C20 7 40 1 60 -3 L60 20 L-60 20Z")); line(g, "M-60 5 C-40 3 -20 6 0 6.6 C20 7 40 1 60 -3", "rgba(134,190,216,.28)", 0.3);
        // the after part, a little apart and lower
        g.save(); g.translate(-30, 6); g.rotate(-0.1); lit(g, P("M-9.4 -4.4 L-9 -8.4 L-2.4 -8.8 L-2 -4.6Z"), dk, rim, 0.12, 0.35); line(g, "M-9 -7 L-15.4 -8.4", "#235477", 0.7); lit(g, P("M-17.6 -3.8 C-8 -4.6 4 -4.4 11.6 -5.4 L10.2 -3.2 L12.6 -1.6 L10 .6 L11.4 3 L8.6 5.2 L-12 5.4 C-15.6 3.4 -17.4 0 -17.6 -3.8Z"), body, rim, 0.1, 0.45); for (let x = -16; x < 9; x += 2.4) line(g, `M${x} -4.2 L${x} -5.9`, th, 0.16); line(g, "M-17 -5.8 C-8 -6.4 2 -6.2 8.6 -6.5", th, 0.18); g.restore();
        // the forward part, upright, with the gun mount and bridge
        g.save(); g.translate(12, 1); g.rotate(-0.07);
        line(g, "M4.4 -16 L2.6 -27.6 M3 -24.6 L6.4 -25.4 M1.4 -21.4 L5.6 -22", "#2a5c80", 0.55); line(g, "M4.1 -16 L2.3 -27.6", "rgba(176,220,238,.6)", 0.16); line(g, "M2.6 -27 C10 -20 20 -13 32 -9", "rgba(140,192,218,.26)", 0.14);
        lit(g, P("M-7 -6 L-6.6 -10.6 L-1.4 -10.8 L-1.2 -14.6 L.6 -14.8 L.8 -16.6 L6.8 -16.8 L7.4 -14.6 L9.6 -14.2 L9.8 -10.4 L13 -10 L13.4 -6Z"), lin(g, 0, -17, 0, -6, "#24557a", "#123a5a"), rim, 0.14, 0.42); g.fillStyle = "rgba(4,18,34,.8)"; [2, 3.9, 5.8].forEach((x) => g.fillRect(x, -15.4, 1.1, 0.8)); line(g, "M-6.6 -8.4 L13 -8 M-1 -12.4 L9.6 -12.2", "rgba(6,26,46,.6)", 0.24);
        lit(g, P("M17 -6.8 L17.2 -9.4 L19.6 -10.6 L23 -10.4 L23.4 -7Z"), dk, rim, 0.14, 0.4); line(g, "M23 -9.2 L30.4 -10.8", "#2a5c80", 0.75); line(g, "M23 -9.5 L30.4 -11.1", "rgba(176,220,238,.55)", 0.16);
        const fwd = P("M-14 -5 L-11.8 -5.6 C2 -5.8 18 -6 27 -8 C31 -9 34 -10.2 36.6 -11.4 C35.8 -6 33.6 0 29.8 5.8 L-10.6 6.4 L-13.6 4 L-11 1.8 L-14.8 -.6 L-12 -2.6Z"); lit(g, fwd, body, rim, 0.08, 0.5);
        g.save(); g.clip(fwd); line(g, "M-14 -2.6 C2 -3 20 -3.4 35 -8", "rgba(150,204,228,.25)", 0.26); for (let i = 0; i < 13; i++) { g.fillStyle = "rgba(4,18,34,.7)"; g.beginPath(); g.arc(-8 + i * 2.9, -3.9 - Math.max(0, i - 8) * 0.36, 0.28, 0, 7); g.fill(); } g.fillStyle = lin(g, 0, -2, 0, 7, "rgba(3,14,30,0)", "rgba(3,14,30,.66)"); g.fillRect(-20, -4, 60, 14); g.restore();
        for (let x = 14; x < 36; x += 2.2) { const y = x < 25 ? -6.5 : -6.5 - (x - 25) * 0.4; line(g, `M${x} ${y} L${x} ${y - 1.9}`, th, 0.16); } line(g, "M14 -8.4 L25 -8.6 C29 -9.8 33 -11.6 36.4 -13", th, 0.18); g.restore();
        haze(g, lin(g, -50, 0, 50, 0, "rgba(10,36,62,.55)", "rgba(10,36,62,.12)"));
        const gr = P("M-60 11 C-44 9.4 -30 11.4 -16 11.6 C0 12 14 8.6 30 6.4 C42 4.8 50 3 60 2 L60 40 L-60 40Z"); g.fillStyle = lin(g, 0, 4, 0, 27, "#15405f", "#04132a"); g.fill(gr); line(g, "M-60 11 C-44 9.4 -30 11.4 -16 11.6 C0 12 14 8.6 30 6.4 C42 4.8 50 3 60 2", "rgba(140,196,222,.4)", 0.3);
        [["M-11 13.4 L-3 12 L-2.4 13.2 L-10 14.6Z"], ["M4 15.8 L8 14.4 L9.4 16 L5.4 17Z"], ["M-22 16 L-17.6 15.4 L-17 16.6 L-21.4 17.2Z"]].forEach(([d]) => lit(g, P(d), "#173f60", "rgba(140,192,216,.7)", 0.1, 0.25));
        fade(g, p.top, p.bot, { side: 22, up: 5, down: 14 });
    },
    move(g, t, dark, low, still) { still(); if (low) return; g.globalAlpha = 0.3; for (let i = 0; i < 9; i++) { const a = (t * 0.02 + i * 0.31) % 1; dot(g, -34 + i * 8.6 + Math.sin(t * 0.15 + i * 2) * 1.6, -26 + a * 38, 0.42, 0.42, "186,218,232"); } g.globalAlpha = 1; }
};

/* Everest turned over: the same pale line drawing as the tower and the canyon. */
DRAW["p-everest"] = {
    paint(g, p) {
        glow(g, 0, -26, 46, 42, "84,140,184", 0.24); const D = (pts) => pts.map((q, i) => (i ? "L" : "M") + q[0] + " " + q[1]).join(" ");
        // neighbours first (Nuptse, Lhotse), then the great pyramid hanging down to the tick
        const nb = (d, e) => { g.fillStyle = `rgba(${INK},.05)`; g.fill(P(d)); line(g, d, `rgba(${INK},.32)`, 0.26); g.fillStyle = `rgba(${INK},.08)`; g.fill(P(e)); };
        nb("M-60 -44 L-50 -33 L-43 -36.4 L-36 -22.6 L-31.6 -27 L-27 -21.6 L-20 -31 L-12 -40 L-8 -64 L-60 -64Z", "M-36 -22.6 L-38 -34 L-44 -46 L-60 -60 L-60 -44 L-50 -33 L-43 -36.4Z"); nb("M12 -44 L19 -30 L23 -24.6 L26 -15.4 L30 -22.6 L33 -21 L40 -34 L47 -31.4 L60 -46 L60 -64 L10 -64Z", "M26 -15.4 L25 -28 L28 -42 L24 -56 L12 -44 L19 -30 L23 -24.6Z");
        // spurs from the summit outward: the mountain is the strips between them, light side and shade side in turn
        const S = [
            [[0, 0], [-3.2, -4.4], [-6, -6.6], [-9.6, -12.8], [-12.6, -14.6], [-16.6, -22], [-22, -26.4], [-25.4, -33.4], [-32.6, -39], [-37, -47.6], [-47, -56], [-52, -64]],
            [[0, 0], [-4.6, -8.4], [-6.4, -14], [-13.6, -23.6], [-14.6, -31], [-24, -41], [-25.6, -50], [-34, -64]],
            [[0, 0], [-2.8, -8.8], [-7.6, -20], [-7, -27], [-15, -40], [-14.4, -50], [-22, -64]],
            [[0, 0], [-0.8, -8], [-3.6, -17], [-1.8, -27], [-6.6, -39], [-3.4, -50], [-8, -64]],
            [[0, 0], [1.6, -7.4], [2.6, -16], [6.6, -27], [5, -37], [11, -50], [9.6, -64]],
            [[0, 0], [3.8, -7.2], [8.4, -18.4], [9, -26], [17, -39], [17, -48], [25, -64]],
            [[0, 0], [2.6, -3], [4.6, -3.6], [8.2, -10], [12.4, -12.6], [15.4, -20], [20.6, -23.4], [24.6, -32.6], [31.4, -37.6], [36, -47], [44, -53], [50, -64]]];
        const A = [0.34, 0.11, 0.38, 0.17, 0.05, 0.12]; g.fillStyle = "rgba(6,18,38,.55)"; g.fill(P(D([...S[0], ...S[6].slice().reverse()]) + "Z"));
        A.forEach((a, i) => { const q = P(D([...S[i], ...S[i + 1].slice().reverse()]) + "Z"); g.fillStyle = lin(g, 0, 0, 0, -64, `rgba(${INK},${a * 1.15})`, `rgba(${INK},${a * 0.5})`); g.fill(q);
            // gullies, slanting the way each face falls
            g.save(); g.clip(q); const r = rnd(50 + i * 9), k = (i - 2.6) * 0.3; for (let j = 0; j < 30; j++) { const y = -5 - r() * 56, x = k * -y + (r() - 0.5) * -y * 0.5, l = 2 + r() * 5; line(g, `M${x} ${y} L${x + k * l + (r() - 0.5)} ${y - l}`, j % 3 ? `rgba(${INK},.17)` : "rgba(6,18,38,.3)", 0.2); } g.restore(); });
        // side spurs, the pale band of rock that rings the summit, ridges
        ["M-13.6 -23.6 L-18.6 -29 L-19.4 -35 L-26 -41", "M-7.6 -20 L-10.8 -27 L-10 -35 L-14 -44", "M-15 -40 L-20 -46 L-20.6 -55", "M8.4 -18.4 L13 -25.6 L13.6 -32 L20 -41", "M6.6 -27 L9.6 -33 L9.4 -40", "M17 -39 L23 -46 L25 -54"].forEach((d) => line(g, d, `rgba(${INK},.3)`, 0.22));
        line(g, "M-6.9 -8.2 L-3.7 -11 L-1.4 -10.2 L1.9 -10.4 L5.2 -10.8 L7.4 -8.8 M-8 -10 L-4.7 -13 L-2.2 -12.4 L2.2 -12.6 L6 -12.8 L9 -10.6", `rgba(${INK},.46)`, 0.24);
        S.slice(1, 6).forEach((l, i) => line(g, D(l), `rgba(${INK},${i === 2 ? 0.7 : 0.42})`, i === 2 ? 0.32 : 0.22)); line(g, D([...S[0].slice().reverse(), ...S[6].slice(1)]), `rgba(${INK},.92)`, 0.4);
        tick(g, 3.4, 9); fade(g, p.top, p.bot, { side: 24, up: 44, down: 0 });
    },
    move(g, t, dark, low, still) { still(); if (low) return; g.globalAlpha = 0.12 + 0.05 * Math.sin(t * 0.5); dot(g, -9 + Math.sin(t * 0.13) * 5, -24, 13, 17, "214,236,250"); g.globalAlpha = 1; }
};

/* The Trieste: a long tank of gasoline for lift, and one steel ball underneath with room for two. */
DRAW["p-trieste"] = {
    paint(g, p) {
        glow(g, 0, -2, 46, 26, "70,138,184", 0.36); const rim = "#d3edf7";
        // conning tower, rail, fin
        lit(g, P("M-5 -9.4 L-4.6 -15.4 L4.4 -15.4 L5.4 -9.4Z"), lin(g, -5, 0, 5, 0, "#2d6389", "#15405f"), rim, 0.3, 0.45); line(g, "M-14 -9.6 L-14 -12.4 L-5 -12.4 M-9.6 -9.6 L-9.6 -12.4 M5.4 -12.4 L16 -12.4 L16 -9.6 M10.8 -9.6 L10.8 -12.4 M2 -15.4 L2 -19.6", "rgba(176,220,238,.7)", 0.3); lit(g, P("M-46 -8 L-41 -12 L-36 -8.4Z"), "#1b4c6e", rim, 0.2, 0.4);
        // hoppers of iron shot, frame, ball
        lit(g, P("M-22 7 L-22 13 L-19 17.4 L-14 17.4 L-11 13 L-11 7Z"), lin(g, -22, 0, -11, 0, "#2b6188", "#10334f"), rim, 0.4, 0.2); lit(g, P("M13 7 L13 13 L16 17.4 L21 17.4 L24 13 L24 7Z"), lin(g, 13, 0, 24, 0, "#2b6188", "#10334f"), rim, 0.4, 0.2);
        line(g, "M-6 7 L-3 13 M8 7 L5 13", "#2b6188", 1.2);
        const k = g.createRadialGradient(-2.4, 11.6, 0.6, 1, 15.4, 8.4); k.addColorStop(0, "#d8edf5"); k.addColorStop(0.3, "#79aec8"); k.addColorStop(1, "#14395a"); g.fillStyle = k; g.beginPath(); g.arc(1, 15.4, 7, 0, 7); g.fill(); line(g, "M-5.8 14 C-2 16.4 4 16.4 7.8 14", "rgba(8,32,54,.4)", 0.3);
        // the window: a cone with a light behind it
        g.fillStyle = "#0a2239"; g.beginPath(); g.ellipse(5, 14.6, 1.9, 2.3, 0.15, 0, 7); g.fill(); g.fillStyle = "#ffe3ab"; g.beginPath(); g.ellipse(5.2, 14.6, 1.15, 1.5, 0.15, 0, 7); g.fill();
        // the float
        const hull = P("M-49 -1.4 C-46 -7 -40 -9.8 -32 -9.8 L32 -9.8 C40 -9.8 46 -7 49 -1.4 C46 4.6 40 7.6 32 7.6 L-32 7.6 C-40 7.6 -46 4.6 -49 -1.4Z"); lit(g, hull, lin(g, 0, -10, 0, 8, [0, "#a9cbdc"], [0.32, "#5f93b0"], [0.66, "#22557a"], [1, "#0c2c48"]), "#f0f9fc", 0.1, 0.5);
        g.save(); g.clip(hull); [-32, -21, -10, 1, 12, 23, 32].forEach((x) => line(g, `M${x} -10 C${x + 1} -4 ${x + 1} 2 ${x} 8`, "rgba(8,34,58,.34)", 0.3)); line(g, "M-50 -1.2 L50 -1.2", "rgba(8,34,58,.3)", 0.26); line(g, "M-46 2.6 L46 2.6", "rgba(200,232,244,.18)", 0.3); g.restore();
        lit(g, P("M-30 7 L30 7 L28 8.8 L-28 8.8Z"), "#15405f", "rgba(176,220,238,.6)", 0, 0.3);
        lit(g, P("M29 8.6 L31.4 8.6 L32 11.6 L28.4 11.6Z"), "#2b6188", rim, 0.2, 0.3); fade(g, p.top, p.bot, { side: 0, up: 6, down: 0 });
    },
    move(g, t, dark, low, still) {
        const y = low ? 0 : Math.sin(t * 0.4) * 0.6; g.save(); g.translate(0, y - 2); beam(g, 30.4, 11, 1.25, 30, 0.42, "226,244,255", 0.36); still(); g.globalAlpha = 0.42 + 0.06 * Math.sin(t * 1.3); dot(g, 5.2, 14.6, 3.6, 3.8, "255,232,184"); g.globalAlpha = 0.9; dot(g, 30.2, 11.6, 2.4, 1.8, "236,248,255"); g.restore(); g.globalAlpha = 1; if (low) return;
        // silt lifted by the landing, light brown in the lamp
        for (let i = 0; i < 7; i++) { const a = (t * 0.035 + i / 7) % 1; g.globalAlpha = Math.sin(a * Math.PI) * 0.16; dot(g, -30 + i * 11 + a * 6, 29 - a * 5, 10 + a * 6, 3 + a * 2.4, "188,204,208"); } g.globalAlpha = 1;
    }
};

/* ---------- drawing one ---------- */
/* The still part of each place is kept as a picture. While the camera zooms, one picture is stretched instead of painting a
   new one every frame. The next few places down are painted ahead when the browser is idle, so a dive never waits for one.
   Oldest go first when all of them together pass ROOM pixels. */
const topOf = (p) => (p.art == null ? p.top : p.art), ROOM = 11e6, kept = []; let used = 0, queue = [], idle = 0;
const soon = typeof requestIdleCallback === "function" ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 120);
function paintOne(p, px) {
    const k = px / 100, half = p.half || 50, top = topOf(p), s = document.createElement("canvas"); s.width = Math.ceil(half * 2 * k); s.height = Math.ceil((p.bot - top) * k);
    const g = s.getContext("2d"); g.setTransform(k, 0, 0, k, half * k, -top * k); g.lineCap = g.lineJoin = "round"; DRAW[p.id].paint(g, p);
    // the deep ones get their own light added once more: the sea lays a lot of dark water over them
    if (p.ft > 3500) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.2; g.drawImage(s, 0, 0); }
    const e = { id: p.id, px, s, a: s.width * s.height }; kept.push(e); used += e.a; while (used > ROOM && kept.length > 1) { const o = kept.shift(); used -= o.a; o.s.width = o.s.height = 0; } return e;
}
const has = (id, px) => kept.some((e) => e.id === id && e.px >= px * 0.96 && e.px <= px * 1.7);
function later(p, px) { if (has(p.id, px) || queue.some((q) => q.p === p)) return; queue.push({ p, px }); if (!idle) idle = soon(work); }
function work() { idle = 0; const q = queue.shift(); if (q && !has(q.p.id, q.px)) paintOne(q.p, q.px); if (queue.length) idle = soon(work); }
let ratio = 1; const sizeOf = (w) => Math.min(1600, Math.ceil(w * ratio / 16) * 16);
function sprite(p, w) {
    ratio = Math.min(1.5, (typeof devicePixelRatio === "number" && devicePixelRatio) || 1); const px = sizeOf(w); let best = null, i = 0, at = 0;
    for (; i < kept.length; i++) { const e = kept[i]; if (e.id === p.id && e.px >= px * 0.55 && e.px <= px * 2.2 && (!best || Math.abs(e.px - px) < Math.abs(best.px - px))) { best = e; at = i; } }
    if (!best) best = paintOne(p, px); else { if (at < kept.length - 1) { kept.splice(at, 1); kept.push(best); } if (best.px < px * 0.96) later(p, px); }
    return best.s;
}
function ahead(p, w) { const n = PLACES.indexOf(p), v = w / p.w; for (let i = n + 1; i <= n + 3 && i < PLACES.length; i++) later(PLACES[i], sizeOf(PLACES[i].w * v)); if (n) later(PLACES[n - 1], sizeOf(PLACES[n - 1].w * v)); }
let now = null, nowP = null, nowG = null, count = 0;
const still = () => { const h = nowP.half || 50, y = topOf(nowP); nowG.drawImage(now, -h, y, h * 2, nowP.bot - y); };
/** Draws one place with its true depth at 0,0. o.dark: how dark the water is, o.quality 0: no moving parts,
    o.card: for a small picture on its own (the field log): centred and shrunk to fit a box w wide and 0.8 w tall. */
export function drawPlace(ctx, id, t, w, o = {}) {
    const p = BY[id]; if (!p) return; const D = DRAW[id], tall = p.bot - p.top, fit = o.card ? Math.min(1, 80 / tall) : 1, k = w * fit / 100;
    ctx.save(); ctx.scale(k, k); if (o.card) ctx.translate(0, -(p.top + p.bot) / 2); ctx.lineCap = "round";
    now = sprite(p, w * fit); nowP = p; nowG = ctx; if (!o.card && w > 200 && count++ % 90 === 0) ahead(p, w);
    if (o.card && (id === "p-tower" || id === "p-everest")) still(); // fine lines, so twice as strong when they are small
    if (D.move) D.move(ctx, t, o.dark == null ? 1 : o.dark, o.quality === 0, still); else still();
    ctx.restore();
}
