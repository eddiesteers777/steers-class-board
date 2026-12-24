/* ==========================================
   Anchor Board — Depth Finder, the sound of the dive (Dec 22 2026).
   Lapping water at the surface that turns muffled, low and wide on the way down, a far-off whale between about 600 and
   7,000 ft, a hull that creaks in the trenches, a falling rush for each dive and a warm sonar ping on arrival. All of it is
   made here with Web Audio: no sound files, nothing to download.

   It is off until the student turns it on (the site rule: soundOn / setSound in js/hubCelebrate.js), and while it is off
   there is no AudioContext at all. It is meant to sit under thirty Chromebooks at once, so the background stays near
   -30 dBFS, nothing repeats on a beat, a wrong answer is a soft bubble and never a buzzer, and a fixed ceiling at the very
   end keeps every sound under -3 dBFS whatever happens to overlap.

   makeRig(ac) is the instrument and works on any audio context, so tools can render it to samples and measure it.
   makeSound() is what the game uses: the switch, the tab, and the start and stop of the rig.
========================================== */
import { soundOn, setSound } from "./hubCelebrate.js?v=4";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const step = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const curve = (n, fn) => Float32Array.from({ length: n }, (_, i) => fn(i / (n - 1)));

/* What the water sounds like at a depth: ft, surface laps, water bed, bed cutoff Hz, pad, pad cutoff Hz, width 0..1.
   The bed and pad go up as their cutoff comes down, so the loudness holds steady while the colour goes dark. */
const WATER = [
    [0, 0.85, 0.26, 1500, 0.4, 1500, 0.35],
    [60, 0.5, 0.5, 1050, 0.6, 1400, 0.45],
    [250, 0.08, 0.78, 780, 0.9, 1250, 0.55],
    [660, 0, 0.86, 660, 1.1, 1100, 0.65],
    [3300, 0, 0.92, 500, 1.25, 900, 0.8],
    [13100, 0, 1, 400, 1.45, 760, 0.9],
    [19700, 0, 1.08, 345, 1.7, 680, 1],
    [36000, 0, 1.15, 300, 1.8, 620, 1],
];
/* The pad's three notes by zone (and a second choice for the top one, so it moves now and then), each set lower than the
   last, so a dive slides the whole chord down. They all agree with D and A, because the ping is in D wherever the sub stops. */
const CHORDS = [[0, 293.66, 369.99, 440, 493.88], [660, 146.83, 220, 329.63, 369.99], [3300, 123.47, 185, 293.66, 329.63], [13100, 98, 146.83, 220, 246.94], [19700, 73.42, 110, 164.81, 146.83]];
const SPARK = [880, 987.77, 1174.66, 1318.51, 1479.98, 1760, 1975.53, 2349.32];   // D major with the clashing notes left out

/* How a dive moves. The same speed over time as the picture (js/depthSea.js, "how a dive moves": a breath, a rush, then the
   water slowing the sub), so what is heard is what is seen. If that one changes, change this one. */
const speed = (p) => step(0, 0.36, p) * Math.pow(1 - step(0.4, 1, p), 1.25);
const SUNK = (() => { const n = 128, t = new Float64Array(n + 1); for (let i = 1; i <= n; i++) t[i] = t[i - 1] + speed((i - 0.5) / n); return t.map((v) => v / t[n]); })();
const sunk = (p) => { const x = clamp(p, 0, 1) * 128, i = Math.min(127, Math.floor(x)); return SUNK[i] + (SUNK[i + 1] - SUNK[i]) * (x - i); };

/* The ceiling: straight up to 0.42, then bends and never passes 0.7 (-3.1 dBFS), however loud the input. */
const CEILING = curve(2049, (x) => { const v = x * 2 - 1, a = Math.abs(v), k = 0.42, top = 0.7; return Math.sign(v) * (a < k ? a : k + (top - k) * Math.tanh((a - k) / (top - k))); });

/* ---------- things worked out once and kept as samples, so playing them costs next to nothing ---------- */
const RATE = 24000;   // plenty for water; half the work and memory of the speaker's own rate
/** Soft hiss (about 3 dB less per octave, no rumble below 100 Hz). Its end is blended into its start so the loop has no seam, and
    the right ear hears the same loop half a turn later, which is as unlike the left as fresh noise and costs nothing. */
function bakeNoise(ac, sec) {
    const n = Math.floor(RATE * sec), x = Math.floor(RATE * 0.5), buf = ac.createBuffer(2, n, RATE), d = buf.getChannelData(0), tail = new Float32Array(x); let a = 0, b = 0, e = 0, low = 0;
    for (let i = -2000; i < n + x; i++) {
        const w = Math.random() * 2 - 1;
        a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; e = 0.57 * e + w * 1.0526913;
        const p = (a + b + e + w * 0.1848) * 0.16; low += (p - low) * 0.026;
        if (i >= n) tail[i - n] = p - low; else if (i >= 0) d[i] = p - low;
    }
    for (let i = 0; i < x; i++) { const u = (i / x) * Math.PI / 2; d[i] = d[i] * Math.sin(u) + tail[i] * Math.cos(u); }
    const o = buf.getChannelData(1), h = n >> 1; o.set(d.subarray(h), 0); o.set(d.subarray(0, h), n - h);
    return buf;
}
/** How hard the water laps, moment to moment: uneven swells, 0 to about 1. Drives a volume, so it is never heard itself. */
function bakeLaps(ac, sec) {
    const r = 8000, n = Math.floor(r * sec), buf = ac.createBuffer(1, n, r), d = buf.getChannelData(0);
    for (let t = 0; t < sec; t += rnd(1.2, 3.1)) {
        const up = rnd(0.25, 0.6), down = rnd(0.9, 2), v = rnd(0.35, 0.95), len = Math.floor((up + down) * r), at = Math.floor(t * r);
        const shape = (s) => v * (s < up ? step(0, up, s) : Math.pow(Math.max(0, 1 - (s - up) / down), 2.2));
        for (let b = 0; b < len; b += 64) { const y = shape(b / r), z = shape((b + 64) / r); for (let i = 0; i < 64; i++) d[(at + b + i) % n] += y + (z - y) * i / 64; }
    }
    return buf;
}
/** A crowd of bubbles (a bubble is a short ring that rises in pitch). Loops: what runs past the end comes in at the start. */
function bakeBubbles(ac, sec, count) {
    const n = Math.floor(RATE * sec), buf = ac.createBuffer(2, n, RATE), L = buf.getChannelData(0), R = buf.getChannelData(1);
    for (let k = 0; k < count; k++) {
        const f = 380 * Math.pow(2, rnd(0, 2.6)), dec = 26 / f + 0.006, len = Math.floor(dec * 5 * RATE), at = Math.floor(rnd(0, n)), v = rnd(0.12, 0.5) * Math.pow(500 / f, 0.35), p = rnd(0.15, 0.85);
        const w = 2 * Math.PI * f / RATE, die = Math.exp(-1 / (dec * RATE)), up = 1 / (0.002 * RATE), bend = 0.55 / (dec * 3 * RATE);
        for (let i = 0, ph = 0, a = v; i < len; i++) {
            ph += w * (1 + Math.min(0.55, i * bend)); a *= die;
            const y = Math.sin(ph) * a * Math.min(1, i * up) * (1 - i / len), j = (at + i) % n;
            L[j] += y * (1 - p); R[j] += y * p;
        }
    }
    return buf;
}
/** Metal under load: it sticks and slips, and each slip rings the same few tones of the hull. */
function bakeCreak(ac) {
    const r = RATE / 2, sec = rnd(1.1, 1.9), n = Math.floor(r * sec), buf = ac.createBuffer(1, n, r), d = buf.getChannelData(0), base = rnd(150, 210);
    const modes = [[1, 0.9], [1.63, 0.7], [2.41, 0.45], [3.87, 0.22]].map(([m, v]) => { const f = base * m, q = Math.exp(-Math.PI * (f / 16) / r); return { a: 2 * q * Math.cos(2 * Math.PI * f / r), b: -q * q, g: v * (1 - q) * 2, y: 0, z: 0 }; });
    let next = 0, top = 0, low = 0;
    for (let i = 0; i < n; i++) {
        const u = i / n; let hit = 0;
        if (i >= next) { hit = rnd(0.5, 1); next = i + r / (15 + 34 * Math.sin(Math.PI * Math.pow(u, 0.7)) * rnd(0.75, 1.25)); }
        let s = 0; for (const m of modes) { const y = (hit + (Math.random() - 0.5) * 0.02) * m.g + m.a * m.y + m.b * m.z; m.z = m.y; m.y = y; s += y; }
        low += (s - low) * 0.06; d[i] = (s - low) * step(0, 0.18, u) * (1 - step(0.55, 1, u)); top = Math.max(top, Math.abs(d[i]));
    }
    for (let i = 0; i < n; i++) d[i] /= top || 1;
    return buf;
}
/** The open sea as a room: 2.2 s of fading hiss that loses its brightness as it goes. */
function bakeRoom(ac) {
    const n = Math.floor(ac.sampleRate * 2.2), buf = ac.createBuffer(2, n, ac.sampleRate), env = (u) => Math.exp(-5.6 * u) * Math.min(1, u * 60) * (1 - step(0.85, 1, u));
    for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c); let y = 0;
        for (let b = 0; b < n; b += 64) {   // the fade is worked out every 64 samples and slid between, which is what keeps this quick
            const u = b / n, open = 0.42 * (1 - u) * (1 - u) + 0.03, v0 = env(u), v1 = env((b + 64) / n);
            for (let i = 0, m = Math.min(64, n - b); i < m; i++) { y += (Math.random() * 2 - 1 - y) * open; d[b + i] = y * (v0 + (v1 - v0) * i / 64); }
        }
    }
    return buf;
}

/* Samples belong to no one context, so they are made once per visit and used again when the game is reopened. */
const BAKED = {}, BAKE = { noise: (ac) => bakeNoise(ac, 6.1), laps: (ac) => bakeLaps(ac, 13.7), room: bakeRoom, bubbles: (ac) => bakeBubbles(ac, 2.9, 80), creak0: bakeCreak, creak1: bakeCreak, creak2: bakeCreak };
const idOf = (ac, k) => (k === "room" ? k + ac.sampleRate : k), baked = (ac, k) => { const id = idOf(ac, k); return BAKED[id] || (BAKED[id] = BAKE[k](ac)); };
const missing = (ac, list) => list.find((k) => !BAKED[idOf(ac, k)]);   // made one at a time, so a slow laptop never stalls on a tap
const FIRST = ["noise", "laps", "room", "bubbles"], LATER = ["creak0", "creak1", "creak2"];

/** The instrument. Everything it needs for its whole life is made here once; every passing sound unhooks itself when it ends.
    bare: no water behind it, so a tool can measure one sound on its own. later: how to put off the one slow step, readying the room. */
export function makeRig(ac, { bare = false, later = (fn) => fn() } = {}) {
    const now = () => ac.currentTime;
    const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const filt = (type, f, q, to) => {
        const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to);
        try { b.frequency.automationRate = "k-rate"; } catch (e) { /* older browsers work it out for every sample */ }   // a sweep then costs a hundredth as much
        return b;
    };
    const pan = (p, to) => { if (!ac.createStereoPanner) return gain(1, to); const s = ac.createStereoPanner(); s.pan.value = p; s.connect(to); return s; };
    const loop = (buf, rate, to) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; if (to) s.connect(to); return s; };
    const osc = (wave, f, to) => { const o = ac.createOscillator(); if (typeof wave === "string") o.type = wave; else o.setPeriodicWave(wave); o.frequency.value = f; if (to) o.connect(to); return o; };
    const wave = (list) => ac.createPeriodicWave(new Float32Array(list.length + 1), Float32Array.from([0, ...list]));
    const ease = (p, v, tau) => p.setTargetAtTime(v, now(), tau);

    /* the way out: fade, limiter, trim (takes back the boost the browser's limiter adds), ceiling */
    const ceiling = ac.createWaveShaper(); ceiling.curve = CEILING; ceiling.connect(ac.destination);
    const trim = gain(0.482, ceiling), lim = ac.createDynamicsCompressor(); lim.connect(trim);
    lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.22;
    const master = gain(0, lim), amb = gain(0, master), fx = gain(1, master);
    const room = ac.createConvolver(); later(() => { room.buffer = baked(ac, "room"); }); room.connect(gain(1.1, master));
    /* the sonar echo: left, right, left, each one softer and duller */
    const echoL = ac.createDelay(1), echoR = ac.createDelay(1), dull = filt("lowpass", 1500, 0.2, echoL), back = gain(0.4, dull), echo = gain(1, dull);
    echoL.connect(echoR); echoR.connect(back); echoL.connect(pan(-0.7, gain(0.5, master))); echoR.connect(pan(0.7, gain(0.36, master)));

    const noise = baked(ac, "noise"), warm = wave([1, 0.42, 0.22, 0.12, 0.07, 0.04]), soft = wave([1, 0.2, 0.05]);

    /* ---------- the water you hang in ---------- */
    const always = [];
    const sea = gain(0.2, bare ? null : amb), surf = gain(0, sea), bed = gain(0, sea), pad = gain(0, sea);
    {   // laps: the same hiss through two swells that never line up, one on each side
        const laps = baked(ac, "laps"), hiss = loop(noise, 1); always.push(hiss);
        [[-0.55, 0.93, 900], [0.55, 1.09, 1150]].forEach(([p, rate, f]) => {
            const g = gain(0.05, pan(p, surf)), b = filt("bandpass", f, 0.55, g), s = loop(laps, rate), bright = gain(700);
            hiss.connect(b); s.connect(g.gain); s.connect(bright); bright.connect(b.frequency); always.push(s);
        });
    }
    const bedA = filt("lowpass", 900, 0.3, bed), bedB = filt("lowpass", 900, 0.5, bedA), flow = filt("bandpass", 300, 2.6, gain(0.5, bed));
    {   // the bed: hiss with the top taken off, and a narrow current wandering through it
        const s = loop(noise, 0.73, bedB); s.connect(flow); always.push(s);
    }
    const padL = pan(-0.4, pad), padR = pan(0.4, pad), cutL = filt("lowpass", 900, 0.3, padL), cutR = filt("lowpass", 900, 0.3, padR), tones = [], swell = [];
    [[0.075, 1.6], [0.1, 2], [0.085, 2.4]].forEach(([v, cents], i) => {
        const gl = gain(v, cutL), gr = gain(v, cutR), a = osc(warm, CHORDS[0][i + 1], gl), b = osc(warm, CHORDS[0][i + 1], gr);
        a.detune.value = -cents; b.detune.value = cents; tones.push(a, b); always.push(a, b); swell.push([gl.gain, v], [gr.gain, v]);
    });
    always.forEach((s) => s.start(now(), s.buffer ? rnd(0, s.buffer.duration) : 0));
    ease(amb.gain, 1, 0.9);

    let ft = 0, shown = -1, chord = -1, drift = 1, turn = 0, wet = true;
    const w = new Float32Array(7);
    const water = (tau) => {
        if (chord < 0) tau = 0.01;   // opening at a depth starts there, it does not slide down from the top
        let i = 1; while (i < WATER.length - 1 && ft > WATER[i][0]) i++;
        const a = WATER[i - 1], b = WATER[i], u = clamp((Math.log(ft + 80) - Math.log(a[0] + 80)) / (Math.log(b[0] + 80) - Math.log(a[0] + 80)), 0, 1);
        for (let k = 1; k < 7; k++) w[k] = a[k] + (b[k] - a[k]) * u;
        ease(surf.gain, w[1], tau); ease(bed.gain, w[2], tau); ease(bedA.frequency, w[3], tau); ease(bedB.frequency, w[3], tau);
        ease(flow.frequency, (140 + w[3] * 0.32) * drift, tau); ease(pad.gain, w[4], tau); ease(cutL.frequency, w[5], tau); ease(cutR.frequency, w[5], tau);
        if (padL.pan) { ease(padL.pan, -w[6], tau); ease(padR.pan, w[6], tau); }
        let c = 0; while (c < CHORDS.length - 1 && ft >= CHORDS[c + 1][0]) c++;
        if (c !== chord) { const first = chord < 0; chord = c; tones.forEach((o, n) => ease(o.frequency, CHORDS[c][1 + (n >> 1)], first ? 0.01 : 0.9 + (n >> 1) * 0.35)); }
        shown = ft;
    };

    /* ---------- passing sounds ---------- */
    let live = 0;
    const once = (srcs, nodes) => { let n = srcs.length; live++; srcs.forEach((s) => { s.onended = () => { if (--n) return; live--; srcs.concat(nodes).forEach((x) => x.disconnect()); }; }); };
    /** One struck note: a quick soft start, a long fade that really reaches zero. to: [[where, how much]]. */
    const note = (f, t, { v = 0.1, a = 0.006, d = 0.6, wv = "sine", bend = 1, to = [[fx, 1]] } = {}) => {
        if (live > 60) return;   // far more than a game can ask for; only here so a stuck key could never swamp a slow laptop
        const o = osc(wv, f), g = gain(0); o.connect(g);
        if (bend !== 1) { o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * bend, t + a + d); }
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(v * 0.001, t + a + d); g.gain.linearRampToValueAtTime(0, t + a + d + 0.02);
        const sends = to.map(([n, amt]) => { if (amt === 1) { g.connect(n); return null; } const s = gain(amt, n); g.connect(s); return s; }).filter(Boolean);
        o.start(t); o.stop(t + a + d + 0.03); once([o], [g, ...sends]);
    };
    /** A tone that follows shapes: pitch and loudness drawn as curves. */
    const drawn = (wv, t, sec, hz, vol, to) => {
        const g = gain(0), o = osc(wv, hz[0], g); to.forEach((n) => g.connect(n));
        o.frequency.setValueCurveAtTime(hz, t, sec); g.gain.setValueCurveAtTime(vol, t, sec); o.start(t); o.stop(t + sec + 0.01); return [o, g];
    };
    const bubble = (t, f, v, sec, to) => note(f, t, { v, a: 0.007, d: sec, bend: 1.75, to });

    /** Far away and mostly echo. Pitch drawn by hand from a few steps, smoothed, with a slight tremble. */
    const CALLS = [[0, 2, 5, 5, 3, -2, -5], [-5, -3, 0, 4, 7, 6], [7, 6, 4, 0, -3, -7, -8], [0, 4, 3, -1, 2, -4]];
    const whale = (t, far) => {
        const call = pick(CALLS), sec = rnd(2, 3.4), base = pick([196, 220, 246.94]) * (far ? 0.75 : 1), n = 120;
        const hz = curve(n, (x) => { const p = x * (call.length - 1), i = Math.min(call.length - 2, Math.floor(p)), s = call[i] + (call[i + 1] - call[i]) * step(0, 1, p - i); return base * Math.pow(2, (s + 0.16 * Math.sin(x * sec * 31)) / 12); });
        const v = far ? 0.03 : 0.05, vol = curve(n, (x) => v * step(0, 0.24, x) * (1 - step(0.5, 1, x)) * (0.86 + 0.14 * Math.sin(x * 21)));
        const cut = filt("lowpass", 850, 0.4), p = pan(rnd(-0.7, 0.7), room), dry = gain(0.16, amb); cut.connect(p); cut.connect(dry);
        const [o, g] = drawn(warm, t, sec, hz, vol, [cut]); once([o], [g, cut, p, dry]);
        return sec;
    };
    const creak = (t, v) => {
        const s = ac.createBufferSource(), g = gain(v), p = pan(rnd(-0.8, 0.8), room), dry = gain(0.3, amb), cut = filt("lowpass", 900, 0.3, g);
        s.buffer = baked(ac, pick(LATER)); s.playbackRate.value = rnd(0.7, 1.05); s.connect(cut); g.connect(p); g.connect(dry); s.start(t); once([s], [cut, g, p, dry]);
    };

    /* Now and then, at uneven times. Each has its own clock, and a clock only runs where its sound belongs. */
    const due = { plip: 0, trail: 0, whale: 0, glow: 0, creak: 0 };
    const every = (k, here, first, gap, fn) => {
        const t = now(); if (!here) { due[k] = 0; return; }
        if (!due[k]) { due[k] = t + rnd(first[0], first[1]); return; }
        while (due[k] < t + 1.1) { const at = Math.max(due[k], t + 0.02); fn(at); due[k] = at + rnd(gap[0], gap[1]); }
    };
    let plunge = null;
    /* Called about once a second. The slow wandering of the water is a new target here every few seconds: it never repeats, and
       unlike a running oscillator it costs the audio thread nothing. */
    const tick = () => {
        if (shown !== ft) water(0.4);
        const next = ft > 9000 && missing(ac, LATER); if (next) baked(ac, next);
        const t = now(), calm = !(plunge && t < plunge.end); turn++;
        const [p, v] = swell[turn % swell.length]; ease(p, v * rnd(0.1, 1.5), 2.6);
        if (turn % 5 === 0) { drift = rnd(0.72, 1.4); ease(flow.frequency, (140 + w[3] * 0.32) * drift, 2.4); ease(bed.gain, w[2] * rnd(0.86, 1.12), 2.2); }
        if (turn % 23 === 0) { const f = CHORDS[chord][Math.random() < 0.5 ? 3 : 4]; ease(tones[4].frequency, f, 1.6); ease(tones[5].frequency, f, 1.9); }
        if (wet !== ft < 700 && (ft < 700 || surf.gain.value < 1e-4)) { wet = ft < 700; if (wet) surf.connect(sea); else surf.disconnect(); }   // no laps to work out down here
        every("plip", calm && ft < 160, [0.3, 1.5], [0.35, 2.6], (at) => bubble(at, rnd(520, 1300), rnd(0.016, 0.042) * (1 - ft / 260), rnd(0.05, 0.12), [[amb, 1], [room, 0.3]]));
        every("trail", calm && ft >= 60 && ft < 16000, [2, 7], [8, 19], (at) => { for (let i = 0, n = Math.floor(rnd(3, 7)), b = at; i < n; i++, b += rnd(0.05, 0.19)) bubble(b, rnd(330, 760), rnd(0.01, 0.024), rnd(0.06, 0.13), [[amb, 1], [room, 0.5]]); });
        every("whale", calm && ft >= 600 && ft <= 7000, [7, 20], [38, 85], (at) => { const sec = whale(at, false); if (Math.random() < 0.5) whale(at + sec + rnd(1.2, 3), true); });
        every("glow", calm && ft >= 3300, [4, 12], [11, 28], (at) => { const i = Math.floor(rnd(0, 4)); note(SPARK[i], at, { v: 0.018, a: 0.05, d: 1.6, wv: soft, to: [[room, 1]] }); if (Math.random() < 0.6) note(SPARK[i + 2], at + rnd(0.25, 0.6), { v: 0.012, a: 0.05, d: 1.8, wv: soft, to: [[room, 1]] }); });
        every("creak", calm && ft >= 15000, [6, 18], [20, 52], (at) => creak(at, ft >= 19700 ? rnd(0.05, 0.085) : 0.035));
    };

    /** Ends a dive that is still sounding (the student skipped ahead, or a new one began). */
    const land = () => { if (plunge && now() < plunge.end) { ease(plunge.out.gain, 0, 0.05); plunge.srcs.forEach((s) => s.stop(now() + 0.4)); } plunge = null; };
    /** The fall. Loudness follows the sub's speed and pitch follows how far it has sunk, and every part is at zero when it stops. */
    const dive = (ms = 1600, tier = 1) => {
        land();
        const T = clamp(+ms || 1600, 300, 15000) / 1000, k = clamp(Math.round(+tier) || 1, 1, 3), t = now() + 0.01, n = 96, out = gain(1, fx), lid = filt("lowpass", 9000, 0.3, out), srcs = [], nodes = [out, lid];
        const wait = Math.min(0.33, T * 0.2) / T, on = (x) => clamp((x - wait) / (1 - wait), 0, 1), F = curve(n, (x) => sunk(on(x))), E = curve(n, (x) => Math.pow(speed(on(x)), 0.55)), shape = (fn) => F.map((f, i) => fn(f, E[i], i / (n - 1)));   // f: how far it has sunk, e: how loud, x: time
        lid.frequency.setValueCurveAtTime(shape((f) => 9000 * Math.pow([0.16, 0.1, 0.06][k - 1], f)), t, T);   // a lid closing over all of it
        const sweep = (buf, rate, type, q, from, to, vol) => {
            const g = gain(0, lid), b = filt(type, from, q, g), s = loop(buf, rate, b);
            b.frequency.setValueCurveAtTime(shape((f) => from * Math.pow(to / from, f)), t, T); g.gain.setValueCurveAtTime(shape(vol), t, T);
            s.start(t, rnd(0, buf.duration)); s.stop(t + T + 0.01); srcs.push(s); nodes.push(g, b); return s;
        };
        sweep(noise, 1, "bandpass", 1.5, 2400, [420, 270, 180][k - 1], (f, e) => 1.15 * e);                                            // water tearing past
        sweep(noise, 0.61, "lowpass", 2.5, 820, [240, 180, 140][k - 1], (f, e) => 0.42 * e);                                          // the weight of it
        const b = sweep(baked(ac, "bubbles"), 1, "lowpass", 0.4, 5200, 700, (f, e, x) => 0.34 * step(0, Math.min(0.15, 0.12 / T), x) * (0.25 + 0.75 * Math.pow(1 - x, 1.6)) * (1 - step(0.7, 1, x)));   // bubbles: at once, on the breath before it goes, then slower and fewer
        b.playbackRate.setValueCurveAtTime(shape((f) => 1.35 * Math.pow(0.42, f)), t, T);
        /* The falling tone is a stack of octaves, faded in at the top and out at the bottom, so it sinks for as long as the
           dive lasts and never turns into a slide whistle. A deeper dive falls further. */
        const drop = [0.8, 1.5, 2.4][k - 1];
        for (let i = 0; i < 5; i++) {
            const hz = shape((f) => 73.42 * Math.pow(2, i + (k === 3 ? 0.6 : 0.2) - drop * f + drop * 0.5)), vol = shape((f, e, x) => 0.05 * e * Math.exp(-Math.pow((Math.log2(hz[Math.round(x * (n - 1))]) - Math.log2(430) + 1.5 * f) / 0.95, 2)));
            [-6, 6].forEach((c) => { const [o, g] = drawn("sine", t, T, hz, vol, [out]); o.detune.value = c; srcs.push(o); nodes.push(g); });
        }
        if (k > 1) {   // the drop in the stomach. The overtones are for small speakers, which cannot play the low note itself.
            const f0 = k === 3 ? 104 : 98, f1 = k === 3 ? 36.7 : 55, v = k === 3 ? 0.24 : 0.11;
            const [o, g] = drawn(warm, t, T, shape((f) => f0 * Math.pow(f1 / f0, f)), shape((f, e, x) => v * step(wait, 0.5, x) * (1 - step(0.7, 1, x))), [out]); srcs.push(o); nodes.push(g);
        }
        once(srcs, nodes); plunge = { out, srcs, end: t + T };
        amb.gain.cancelScheduledValues(now()); ease(amb.gain, 0.5, 0.2); amb.gain.setTargetAtTime(1, t + T * 0.85, 0.5);     // the water steps back for it
    };
    /** Sonar: one warm ping and its echo. A better answer rings a fuller chord. Near the bottom the echo comes back sooner, as it would. */
    const arrive = (tier = 1) => {
        land(); if (shown !== ft) water(0.4);
        const k = clamp(Math.round(+tier) || 1, 1, 3), t = now() + 0.015, gap = 0.52 - 0.26 * clamp(ft / 36000, 0, 1), far = [[fx, 1], [echo, 0.6], [room, 0.55]];
        echoL.delayTime.setValueAtTime(gap, now()); echoR.delayTime.setValueAtTime(gap, now());
        const ping = (f, at, v, d) => { note(f, at, { v, d, bend: 0.994, to: far }); note(f * 2, at, { v: v * 0.2, d: d * 0.5, to: far }); note(f * 3.01, at, { v: v * 0.06, d: d * 0.25, to: far }); };
        ping(587.33, t, 0.22, 1.2);
        const bloom = (f, at, v, d) => note(f, at, { v, a: 0.16, d, wv: warm, to: [[fx, 1], [room, 0.5]] });
        bloom(146.83, t, 0.035 + 0.01 * k, 1 + 0.4 * k);
        if (k > 1) { ping(880, t + 0.15, 0.13, 1.2); bloom(220, t + 0.05, 0.036, 1.8); }
        if (k > 2) { ping(1174.66, t + 0.3, 0.095, 1.4); ping(1479.98, t + 0.47, 0.055, 1.6); bloom(293.66, t + 0.1, 0.03, 2.4); bloom(369.99, t + 0.16, 0.026, 2.6); note(82, t, { v: 0.2, a: 0.03, d: 1.1, bend: 0.62, wv: soft }); }
    };
    /** Not yet: two round bubbles going up. */
    const miss = () => { const t = now() + 0.01, to = [[fx, 1], [room, 0.22]]; bubble(t, 232, 0.13, 0.2, to); bubble(t + 0.13, 300, 0.1, 0.17, to); bubble(t + 0.29, 520, 0.025, 0.09, to); };
    /* Finds that come close together climb a scale, so meeting three things on one dive sounds like three things. */
    let run = 0, lastFind = -9, lastTap = -9;
    const find = () => {
        const t = now() + 0.01, since = t - lastFind; if (since < 0.09) return;
        run = since < 3 ? Math.min(run + 1, 4) : 0; lastFind = t;
        [0, 1, 3].forEach((s, i) => note(SPARK[run + s], t + i * 0.07, { v: 0.075 - i * 0.014, a: 0.004, d: 0.5 + i * 0.2, wv: soft, to: [[fx, 1], [room, 0.6]] }));
    };
    const tap = () => { const t = now() + 0.005; if (t - lastTap < 0.04) return; lastTap = t; note(690, t, { v: 0.02, a: 0.004, d: 0.045, bend: 1.3 }); };

    return {
        depth(v) { ft = clamp(+v || 0, 0, 36000); }, show() { if (shown !== ft) water(0.18); }, tick, dive, arrive, miss, find, tap,
        fade(v, tau) { master.gain.cancelScheduledValues(now()); ease(master.gain, v, tau); },
        count: () => live,
    };
}

/** The sound for one game. Nothing here ever throws: with no audio in the browser every call is simply quiet. */
export function makeSound() {
    let ac = null, rig = null, up = false, ft = 0, beat = 0, closing = 0, drew = 0, born = 0;
    const hidden = () => typeof document !== "undefined" && document.hidden;
    const quiet = (fn) => (...a) => { try { return fn(...a); } catch (e) { /* no audio here */ } };
    const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
    const drop = () => { const old = ac; ac = rig = null; if (old && old.state !== "closed") Promise.resolve(old.close()).catch(() => {}); };
    /* The context has to open inside the tap; the samples and the rig follow over the next few moments. */
    const build = quiet((mine) => {
        if (mine !== ac || rig) return;
        try {
            if (missing(ac, FIRST)) { setTimeout(() => { try { baked(mine, missing(mine, FIRST)); } catch (e) { return; } build(mine); }, 25); return; }
            rig = makeRig(ac, { later: (fn) => setTimeout(quiet(fn), 60) });
        } catch (e) { drop(); return; }
        rig.depth(ft); rig.show(); sync();
    });
    /* One place decides what should be true: playing, paused with the tab, or gone. Everything else just calls it. */
    const sync = quiet(() => {
        clearTimeout(closing); closing = 0;
        const on = up && soundOn();
        if (on && !hidden()) {
            if (!ac) {
                const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
                ac = new AC({ latencyHint: "balanced" }); born = clock();
                build(ac); if (!ac) return;
            }
            if (ac.state !== "running") Promise.resolve(ac.resume()).catch(() => {});
            if (rig) rig.fade(1, 0.12); if (!beat) beat = setInterval(beatOnce, 1000);
            return;
        }
        clearInterval(beat); beat = 0; if (!ac) return;
        if (rig) rig.fade(0, on ? 0.03 : 0.08);
        closing = setTimeout(quiet(() => { closing = 0; if (on) Promise.resolve(ac.suspend()).catch(() => {}); else drop(); }), on ? 180 : 500);
    });
    const beatOnce = quiet(() => { if (!soundOn()) sync(); else if (rig && ac.state === "running") rig.tick(); });
    /* A sound asked for while the browser still holds the audio back would pile up and all play at once later, so it is dropped. */
    const play = (k) => quiet((...a) => {
        if (!up || hidden()) return;
        if (!soundOn()) { if (ac) sync(); return; }
        if (!ac || ac.state !== "running") sync();
        if (rig && (ac.state === "running" || clock() - born < 400)) rig[k](...a);
    });
    return {
        on: () => !!quiet(soundOn)(),
        set: quiet((v) => { setSound(!!v); sync(); }),
        start: quiet(() => { if (!up && typeof document !== "undefined") document.addEventListener("visibilitychange", sync); up = true; sync(); }),
        depth: quiet((v) => { ft = v; if (!rig) return; rig.depth(v); const t = clock(); if (t - drew > 90) { drew = t; rig.show(); } }),   // called on every frame of a dive
        dive: play("dive"), arrive: play("arrive"), miss: play("miss"), find: play("find"), tap: play("tap"),
        stop: quiet(() => { up = false; if (typeof document !== "undefined") document.removeEventListener("visibilitychange", sync); sync(); }),
    };
}
