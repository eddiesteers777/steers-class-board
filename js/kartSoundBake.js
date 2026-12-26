/* ==========================================
   Anchor Board — the sounds of kart country, made by arithmetic (Dec 26 2026, QUEUE 404). No sound files, nothing to download, nothing recorded: every hit, chime, tire and instrument here is worked out once
   into a list of numbers when the game opens, and js/kartSound.js plays those. Playing a list costs a weak Chromebook next to nothing; working all this out while driving would not.
   No Web Audio and no page in this file, so node can test it (tools/hub/kart-sound.test.mjs).

     RATE                 numbers a second in every list
     SFX   { name: (rnd) -> Float32Array }              things that happen once. All equally loud (see even()); how loud each is played is js/kartSound.js's business
     LOOPS { name: (rnd) -> Float32Array }              tires, sliding, the sea ...: go round without a seam
     *KIT(rnd) -> { name: { list: [{ base, x (whole numbers to 32767) }], ... } } the band's instruments (js/kartMusic.js), a note at a time
     dice(seed) -> rnd    the same numbers every time, so a sound is the same on every Chromebook

   How: ring() is a struck thing (a sine that dies away), puff() is air (noise through a filter that may slide), sing() is a voice (one cycle drawn once, read at a moving speed), pluck() is a string
   (Karplus and Strong's: a burst of noise going round a delay as long as one wave). Everything is made of those four.
========================================== */
export const RATE = 32000;
const TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, u) => a + (b - a) * u;
export const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const secs = (s) => new Float32Array(Math.round(s * RATE));

/* ---------- the four ways to make a sound ---------- */
/** Struck: a sine at f that dies to a third in tau seconds, sliding toward `to`. */
function ring(x, at, f, tau, g, to = f, glide = 0.04, a = 0.0015) {
    const i0 = Math.round(at * RATE), n = Math.min(x.length - i0, Math.ceil(tau * 7 * RATE)), die = Math.exp(-1 / (tau * RATE)), bend = Math.exp(-1 / (glide * RATE)), up = a * RATE; let e = g, p = 0, d = f - to;
    if (!d) { const w = (TAU * f) / RATE, c = 2 * die * Math.cos(w), q = die * die; let y2 = 0, y1 = g * die * Math.sin(w); for (let i = 1; i < n; i++) { x[i0 + i] += i < up ? (y1 * i) / up : y1; const y = c * y1 - q * y2; y2 = y1; y1 = y; } return x; }   // a steady note needs no sine at all: each number comes from the two before it
    for (let i = 0; i < n; i++) { x[i0 + i] += Math.sin(p) * e * (i < up ? i / up : 1); p += (TAU * (to + d)) / RATE; d *= bend; e *= die; } return x;
}
/** A filter with a frequency that can move (a state variable one: it never blows up). kind: "low" | "band" | "high". */
function sieve(kind, q) { let g = 0, k = 1 / q, a1 = 0, a2 = 0, a3 = 0, s1 = 0, s2 = 0; return { at(f) { g = Math.tan((Math.PI * clamp(f, 20, RATE * 0.46)) / RATE); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }, go(v) { const v3 = v - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; return kind === "low" ? v2 : kind === "band" ? v1 * k : v - k * v1 - v2; } }; }
const strain = (x, kind, f, q = 0.707) => { const s = sieve(kind, q); s.at(f); for (let i = 0; i < x.length; i++) x[i] = s.go(x[i]); return x; };
/** Air: noise through a filter that slides from f to `to`; it swells for a, stays for hold, dies in tau. */
function puff(x, at, rnd, { f, to = f, slide = 0.08, q = 0.8, kind = "band", a = 0.002, hold = 0, tau = 0.05, g = 1 }) {
    const i0 = Math.round(at * RATE), A = a * RATE, B = A + hold * RATE, n = Math.min(x.length - i0, Math.ceil(B + tau * 6.5 * RATE)), die = Math.exp(-1 / (tau * RATE)), s = sieve(kind, q); let e = g;
    for (let i = 0; i < n; i++) { if (!(i & 31)) s.at(to + (f - to) * Math.exp(-i / (slide * RATE))); const u = i < A ? i / A : 1; if (i > B) e *= die; x[i0 + i] += s.go(rnd() * 2 - 1) * e * u * u; } return x;
}
/** One cycle with these harmonics (loudness of the 1st, 2nd ...). */
function cycle(parts) { const t = new Float32Array(1025); for (let h = 0; h < parts.length; h++) if (parts[h]) for (let i = 0; i < 1025; i++) t[i] += Math.sin((TAU * i * (h + 1)) / 1024 + h * h * 0.7) * parts[h]; return t; }
/** A voice: that cycle at hz(u) and as loud as amp(u), u from 0 to 1 over len seconds. */
function sing(x, at, len, hzOf, amp, table) {
    const i0 = Math.round(at * RATE), n = Math.min(x.length - i0, Math.round(len * RATE)); let p = 0, f = hzOf(0), g = amp(0), df = 0, dg = 0;
    for (let i = 0; i < n; i++) { if (!(i & 31)) { const u = Math.min(1, (i + 32) / n); df = (hzOf(u) - f) / 32; dg = (amp(u) - g) / 32; } f += df; g += dg; const v = p * 1024, k = v | 0; x[i0 + i] += (table[k] + (table[k + 1] - table[k]) * (v - k)) * g; p += f / RATE; if (p >= 1) p -= 1; } return x;
}
/** A string: exactly in tune (the part of a sample left over is made up by a small all-pass). soft: how dull the pluck; pick: where along the string; keep: how long it rings. */
function pluck(f, s, rnd, { soft = 0.4, pick = 0.17, keep = 0.997, damp = 0.5 } = {}) {
    const x = secs(s), want = RATE / f - damp, N = Math.floor(want - 0.2), fr = want - N, c = (1 - fr) / (1 + fr), d = new Float32Array(N); let l = 0, sum = 0; for (let i = 0; i < N; i++) { l += (rnd() * 2 - 1 - l) * (1 - soft); d[i] = l; sum += l; }
    const p = Math.max(1, Math.round(N * pick)), e = d.slice(); for (let i = 0; i < N; i++) d[i] = e[i] - sum / N - (e[(i + N - p) % N] - sum / N); let k = 0, last = 0, ax = 0, ay = 0;
    for (let i = 0; i < x.length; i++) { const v = d[k]; x[i] = v; const y = ((1 - damp) * v + damp * last) * keep; last = v; const z = c * y + ax - c * ay; ax = y; ay = z; d[k] = z; if (++k === N) k = 0; } return x;
}

/* ---------- finishing ---------- */
/** How loud it is to a small speaker: the loudest twentieth of a second, bass taken out. */
export function loud(x) { const k = 1 - Math.exp((-TAU * 220) / RATE), w = Math.round(RATE * 0.05); let lp = 0, s = 0, best = 0; const q = new Float32Array(w); for (let i = 0; i < x.length; i++) { lp += (x[i] - lp) * k; const v = (x[i] - lp) ** 2, j = i % w; s += v - q[j]; q[j] = v; if (s > best) best = s; } return Math.sqrt(Math.max(best, 0) / w); }
/** Everything equally loud, never over 1, starting and ending in silence. */
function even(x, tail = 0.012, level = 0.25) {
    strain(x, "high", 35); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); const k = Math.min(level / (loud(x) || 1), 0.98 / (top || 1)), a = Math.min(24, x.length), b = Math.min(x.length, Math.round(tail * RATE)); for (let i = 0; i < x.length; i++) x[i] *= k;
    for (let i = 0; i < a; i++) x[i] *= i / a; for (let i = 0; i < b; i++) x[x.length - 1 - i] *= i / b; return x;
}
/** Its end is laid over its start, so it goes round without a seam; then as loud as the other loops. */
function round(x, over = 0.25) { strain(x, "high", 30); const m = Math.round(over * RATE), n = x.length - m, o = x.slice(0, n); for (let i = 0; i < m; i++) { const u = ((i / m) * Math.PI) / 2; o[i] = x[i] * Math.sin(u) + x[n + i] * Math.cos(u); } return flat(o); }
function flat(o) { let s = 0, t = 0; for (const v of o) { s += v * v; t = Math.max(t, Math.abs(v)); } const k = Math.min(0.12 / Math.sqrt(s / o.length || 1), 0.95 / (t || 1)); for (let i = 0; i < o.length; i++) o[i] *= k; return o; }
/** A small room: three echoes that chase each other and blur. Kept inside the note itself, so a room costs nothing while playing. */
function room(x, wet, dark = 2600, T = [0.0371, 0.0437, 0.0533], keep = 0.62) {
    const o = new Float32Array(x.length), k = 1 - Math.exp((-TAU * dark) / RATE); for (const t of T) { const N = Math.round(t * RATE), d = new Float32Array(N); let j = 0, l = 0; for (let i = 0; i < x.length; i++) { const v = d[j]; l += (v - l) * k; d[j] = x[i] + l * keep; if (++j === N) j = 0; o[i] += v; } }
    for (const t of [0.0051, 0.0017]) { const N = Math.round(t * RATE), d = new Float32Array(N); let j = 0; for (let i = 0; i < o.length; i++) { const v = d[j], y = v - 0.6 * o[i]; d[j] = o[i] + 0.6 * y; o[i] = y; if (++j === N) j = 0; } }
    strain(o, "high", 260); for (let i = 0; i < x.length; i++) x[i] += o[i] * wet * 0.4; return x;
}
const drive = (x, k) => { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k); return x; };

/* ---------- things that several sounds share ---------- */
/** A piece of wood: hollow (a box), or hard (a pin). */
function wood(x, at, f, g, r, hard = 0) { for (const [m, t, k] of [[1, 0.034, 1], [2.63, 0.02, 0.6], [4.4, 0.012, 0.42], [6.7, 0.008, 0.26]]) ring(x, at, f * m * (0.97 + 0.06 * r()), t * (hard ? 1.25 : 1), g * k, undefined, 0.04, 0.0006); puff(x, at, r, { f: f * 5, q: 0.7, a: 0.0004, tau: 0.006, g: g * 1.1 }); }
/** A marimba's bar; a glass bell with a click; a vibraphone; a ship's bell. */
function bar(x, at, f, g, r, t = 0.3) { const s = (440 / f) ** 0.45; ring(x, at, f, t * s, g, undefined, 0.04, 0.002); ring(x, at, f * 3.98, 0.055 * s, g * 0.3, undefined, 0.04, 0.001); ring(x, at, f * 9.4, 0.014, g * 0.1, undefined, 0.04, 0.0006); if (r) puff(x, at, r, { f: 900, kind: "low", a: 0.0005, tau: 0.005, g: g * 0.5 }); }
function glass(x, at, f, g, t, r) { ring(x, at, f, t, g, undefined, 0.04, 0.001); ring(x, at, f * 2.0, t * 0.55, g * 0.36); ring(x, at, f * 3.01, t * 0.3, g * 0.16); ring(x, at, f * 4.2, t * 0.12, g * 0.1); puff(x, at, r, { f: 3400, q: 1.2, a: 0.0003, tau: 0.0035, g: g * 1.5 }); }
const BARS = cycle([1, 0, 0, 0.16]);
function vibe(x, at, f, g, t = 0.5) { const T = BARS, n = t * 5; sing(x, at, n, () => f, (u) => g * Math.min(1, u * n * 320) * Math.exp((-u * n) / t) * (0.86 + 0.14 * Math.cos(u * n * TAU * 5.4)) * Math.min(1, (1 - u) * 20), T); }
function ship(x, at, f, g, t = 0.7) { for (const [m, k, d] of [[0.5, 0.3, 1.1], [1, 1, 1], [1.004, 0.45, 0.9], [1.19, 0.36, 0.7], [1.5, 0.22, 0.6], [2, 0.42, 0.55], [2.74, 0.24, 0.32], [3.76, 0.12, 0.2], [5.1, 0.06, 0.1]]) ring(x, at, f * m, t * d, g * k, undefined, 0.04, 0.001); }
const HUSK = cycle([1, 0.7, 0.4, 0.2, 0.1]), KEEN = cycle([0.3, 0.6, 0.9, 0.8, 0.65, 0.5, 0.36, 0.24, 0.14]);
/** Horns together: the higher parts come in later, as they do in brass. */
function brass(x, at, f, len, g, r) { for (const c of [0.9965, 1, 1.0042]) { const ph = r() * 6, F = (u) => f * c * (1 - 0.02 * Math.exp(-u * len * 45)) * (1 + 0.0035 * Math.sin(u * len * 33 + ph) * Math.min(1, u * len * 4)), out = (u) => Math.min(1, ((1 - u) * len) / 0.07); sing(x, at, len, F, (u) => (g / 3) * Math.min(1, (u * len) / 0.018) * out(u), HUSK); sing(x, at, len, F, (u) => (g / 3) * 0.5 * Math.min(1, (u * len) / 0.05) * (0.6 + 0.4 * Math.exp(-u * len * 5)) * out(u), KEEN); } }
/** Grit: a great many tiny clicks. */
function grit(x, r, per, lo, hi, tau, g, from = 0, to = x.length / RATE) { const n = Math.round((to - from) * per); for (let i = 0; i < n; i++) ring(x, from + r() * (to - from) * 0.995, lo * (hi / lo) ** r(), tau * (0.5 + r()), g * (0.15 + r() ** 3), undefined, 0.04, 0.0004); return x; }
/** People: how a mouth shaped "ay" colors a voice. */
const MOUTH = (f) => 1 / (1 + ((f - 640) / 170) ** 2) + 0.75 / (1 + ((f - 1750) / 240) ** 2) + 0.4 / (1 + ((f - 2600) / 260) ** 2) + 0.05;
function shout(x, at, len, f, g, r) { const T = cycle(Array.from({ length: Math.min(18, Math.floor(3400 / f)) }, (_, h) => MOUTH(f * (h + 1)) / (h + 1) ** 0.35)), up = 1.16 + 0.2 * r(), w = 5 + 2 * r(), q = r() * 6; sing(x, at, len, (u) => f * (1 + (up - 1) * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.8) * (1 + 0.012 * Math.sin(u * len * w * 6.28 + q)), (u) => g * Math.min(1, u * 9) * (1 - u) ** 0.9, T); }
const clap = (x, at, g, r) => puff(x, at, r, { f: 900 + 900 * r(), q: 1.4, a: 0.0006, tau: 0.009 + 0.008 * r(), g });

/* ---------- what happens once ----------
   The chimes are all D and A (the root and the fifth), so they agree with whatever key the band is in: js/kartSound.js moves them with it. */
const D4 = 293.66, A4 = 440, D5 = 587.33, E5 = 659.26, Fs5 = 739.99, A5 = 880, B5 = 987.77, D6 = 1174.66, Fs6 = 1479.98, A6 = 1760, D7 = 2349.32;
const whoosh = (len, f, to, g, q = 0.9) => (x, r) => { puff(x, 0, r, { f, to, slide: len * 0.35, q, a: 0.018, hold: len * 0.12, tau: len * 0.2, g }); return x; };
export const SFX = {
    hop: (r) => { const x = secs(0.22); ring(x, 0, 150, 0.045, 0.8, 390, 0.05); ring(x, 0.004, 300, 0.03, 0.3, 780, 0.05); puff(x, 0, r, { f: 700, kind: "low", tau: 0.014, g: 0.5 }); return even(x); },
    land1: (r) => { const x = secs(0.24); ring(x, 0, 150, 0.04, 1, 74, 0.02); puff(x, 0, r, { f: 1100, to: 400, kind: "low", tau: 0.022, g: 0.8 }); wood(x, 0.012, 420, 0.12, r); return even(x); },
    land2: (r) => { const x = secs(0.36); ring(x, 0, 170, 0.06, 1.1, 62, 0.025); puff(x, 0, r, { f: 1500, to: 380, kind: "low", tau: 0.04, g: 1 }); wood(x, 0.01, 330, 0.24, r); wood(x, 0.07, 480, 0.12, r); return even(x); },
    land3: (r) => { const x = secs(0.6); ring(x, 0, 190, 0.08, 1.3, 52, 0.03); puff(x, 0, r, { f: 2200, to: 320, kind: "low", tau: 0.06, g: 1.2 }); wood(x, 0.008, 290, 0.35, r); wood(x, 0.06, 410, 0.24, r); wood(x, 0.12, 560, 0.16, r); for (const t of [0.05, 0.11, 0.18, 0.24]) ring(x, t, 1900 + 700 * r(), 0.02, 0.07); return even(x); },
    wall1: (r) => { const x = secs(0.34); ring(x, 0, 210, 0.045, 1, 96, 0.03); ring(x, 0, 437, 0.03, 0.4, 300, 0.03); puff(x, 0, r, { f: 1700, to: 600, kind: "low", tau: 0.03, g: 1 }); wood(x, 0.006, 380, 0.3, r); grit(x, r, 260, 500, 1700, 0.003, 0.25, 0.01, 0.16); return even(x); },
    wall2: (r) => { const x = secs(0.55); ring(x, 0, 230, 0.06, 1.2, 70, 0.03); puff(x, 0, r, { f: 2600, to: 500, kind: "low", tau: 0.055, g: 1.3 }); for (const [t, f, g] of [[0.004, 260, 0.5], [0.05, 390, 0.3], [0.11, 520, 0.2], [0.19, 450, 0.12]]) wood(x, t, f, g, r); grit(x, r, 420, 450, 2200, 0.003, 0.35, 0.01, 0.3); return even(x); },
    bump1: (r) => { const x = secs(0.26); ring(x, 0, 260, 0.04, 1, 130, 0.03); ring(x, 0, 392, 0.032, 0.5, 210, 0.03); puff(x, 0, r, { f: 900, kind: "low", tau: 0.016, g: 0.7 }); return even(x); },
    bump2: (r) => { const x = secs(0.3); ring(x, 0, 215, 0.05, 1, 105, 0.035); ring(x, 0.012, 330, 0.04, 0.55, 170, 0.03); puff(x, 0, r, { f: 1300, to: 500, kind: "low", tau: 0.024, g: 0.8 }); return even(x); },
    splash: (r) => { const x = secs(0.95); puff(x, 0, r, { f: 5200, to: 850, slide: 0.16, kind: "low", q: 0.6, a: 0.008, hold: 0.04, tau: 0.13, g: 1 }); puff(x, 0.05, r, { f: 3800, to: 1900, slide: 0.3, q: 0.6, a: 0.05, tau: 0.16, g: 0.5 }); for (let i = 0; i < 16; i++) { const f = 480 + 900 * r(); ring(x, 0.06 + 0.55 * r() ** 1.3, f, 0.016, 0.16 * r() + 0.04, f * 1.7, 0.03); } return even(x, 0.05); },
    trick: (r) => { const x = secs(0.5); whoosh(0.34, 700, 3600, 0.45)(x, r); bar(x, 0.02, D5, 0.6, r, 0.12); bar(x, 0.09, A5, 0.6, r, 0.12); bar(x, 0.16, D6, 0.7, r, 0.16); return even(x, 0.04); },
    go1: (r) => { const x = secs(0.55); whoosh(0.42, 500, 1900, 1)(x, r); ring(x, 0, 140, 0.1, 0.5, 290, 0.12, 0.01); return even(x, 0.05); },
    go2: (r) => { const x = secs(0.75); whoosh(0.6, 480, 2700, 1)(x, r); ring(x, 0, 150, 0.14, 0.55, 400, 0.15, 0.01); ring(x, 0, 225, 0.12, 0.3, 600, 0.15, 0.01); return even(x, 0.05); },
    go3: (r) => { const x = secs(1.1); whoosh(0.9, 420, 3600, 1)(x, r); puff(x, 0, r, { f: 260, kind: "low", a: 0.01, tau: 0.16, g: 1.1 }); ring(x, 0, 160, 0.2, 0.6, 560, 0.2, 0.01); ring(x, 0, 240, 0.18, 0.35, 840, 0.2, 0.01); ring(x, 0.02, 320, 0.16, 0.2, 1120, 0.2, 0.01); return even(x, 0.06); },
    pad: (r) => { const x = secs(0.8); whoosh(0.6, 700, 3000, 0.9)(x, r); for (let i = 0; i < 5; i++) ring(x, i * 0.045, D5 * [1, 1.5, 2, 3, 4][i], 0.07, 0.34 - i * 0.045, undefined, 0.04, 0.004); return even(x, 0.05); },
    tow: (r) => { const x = secs(0.8); puff(x, 0, r, { f: 2600, to: 700, slide: 0.14, q: 0.8, a: 0.07, tau: 0.16, g: 1 }); ring(x, 0.02, 180, 0.16, 0.4, 420, 0.2, 0.03); return even(x, 0.05); },
    tier1: (r) => { const x = secs(0.6); glass(x, 0, A5, 1, 0.11, r); return even(x, 0.03); },
    tier2: (r) => { const x = secs(0.75); glass(x, 0, A5, 0.75, 0.08, r); glass(x, 0.075, D6, 1, 0.13, r); return even(x, 0.03); },
    tier3: (r) => { const x = secs(1.05); glass(x, 0, D6, 0.7, 0.08, r); glass(x, 0.07, A6, 0.85, 0.1, r); glass(x, 0.14, D7, 0.8, 0.2, r); ring(x, 0.14, D6, 0.2, 0.5); return even(x, 0.04); },
    pop: (r) => { const x = secs(0.3); ring(x, 0, 150, 0.03, 1, 70, 0.015); puff(x, 0, r, { f: 1500, to: 500, kind: "low", a: 0.0008, tau: 0.018, g: 1.2 }); puff(x, 0.07, r, { f: 1100, kind: "low", a: 0.0008, tau: 0.012, g: 0.5 }); ring(x, 0.07, 130, 0.018, 0.4, 80, 0.015); return even(x); },
    putt: (r) => { const x = secs(0.12); ring(x, 0, 140, 0.016, 1, 80, 0.012); puff(x, 0, r, { f: 900, to: 450, kind: "low", a: 0.0008, tau: 0.009, g: 0.8 }); return even(x); },
    chirp: () => { const x = secs(0.16); sing(x, 0, 0.13, (u) => 980 - 260 * u, (u) => 0.6 * Math.min(1, u * 14) * (1 - u) ** 1.5, cycle([1, 0.35, 0.2, 0.08])); return even(strain(x, "low", 2400)); },
    crate: (r) => { const x = secs(0.75); puff(x, 0, r, { f: 1800, to: 700, q: 0.6, a: 0.0006, tau: 0.03, g: 0.9 }); for (const [t, f, g] of [[0, 240, 0.8], [0.016, 370, 0.6], [0.05, 520, 0.45], [0.09, 310, 0.4], [0.15, 640, 0.28], [0.23, 430, 0.24], [0.33, 560, 0.14], [0.47, 390, 0.08]]) wood(x, t, f * (0.92 + 0.16 * r()), g, r); return even(x, 0.04); },
    barrel: (r) => { const x = secs(0.85); for (const [t, g] of [[0, 1], [0.2, 0.42], [0.36, 0.25], [0.5, 0.14]]) { for (const [f, d, k] of [[128, 0.09, 1], [233, 0.06, 0.7], [402, 0.035, 0.45], [718, 0.02, 0.25]]) ring(x, t, f * (0.97 + 0.06 * r()), d, g * k); puff(x, t, r, { f: 1000, tau: 0.01, g: g * 0.5 }); } return even(x, 0.05); },
    cone: (r) => { const x = secs(0.36); for (const [t, g] of [[0, 1], [0.12, 0.35], [0.21, 0.2]]) { ring(x, t, 760, 0.018, g, 430, 0.02); ring(x, t, 1380, 0.01, g * 0.4, 900, 0.02); puff(x, t, r, { f: 2100, tau: 0.006, g: g * 0.5 }); } return even(x); },
    tires: (r) => { const x = secs(0.42); for (const [t, g] of [[0, 1], [0.1, 0.5], [0.19, 0.3]]) { ring(x, t, 190, 0.045, g, 95, 0.03); ring(x, t, 310, 0.03, g * 0.4, 180, 0.03); ring(x, t, 520, 0.016, g * 0.3, 380, 0.03); puff(x, t, r, { f: 1200, kind: "low", tau: 0.022, g: g * 0.9 }); } return even(x); },
    hay: (r) => { const x = secs(0.5); puff(x, 0, r, { f: 2600, to: 1200, q: 0.5, a: 0.006, tau: 0.06, g: 0.8 }); ring(x, 0, 120, 0.04, 0.6, 70, 0.02); grit(x, r, 500, 1500, 5200, 0.0012, 0.35, 0.02, 0.4); return even(x, 0.04); },
    sign: (r) => { const x = secs(0.6); wood(x, 0, 620, 1, r); wood(x, 0.013, 880, 0.5, r); for (let i = 0; i < 6; i++) wood(x, 0.09 + i * 0.055 + 0.01 * r(), 760 - i * 20, 0.3 * 0.75 ** i, r); return even(x, 0.04); },
    flag: (r) => { const x = secs(0.36); for (const [t, g] of [[0, 1], [0.07, 0.6], [0.15, 0.35]]) puff(x, t, r, { f: 1500, to: 800, q: 0.7, a: 0.008, tau: 0.022, g }); ring(x, 0, 940, 0.02, 0.2); return even(x, 0.03); },
    pumpkin: (r) => { const x = secs(0.44); ring(x, 0, 205, 0.05, 1, 110, 0.02); ring(x, 0, 350, 0.025, 0.5, 220, 0.02); puff(x, 0.01, r, { f: 1300, to: 500, q: 0.7, a: 0.004, tau: 0.04, g: 0.8 }); for (let i = 0; i < 6; i++) { const f = 420 + 300 * r(); ring(x, 0.05 + 0.2 * r(), f, 0.012, 0.16, f * 1.5, 0.02); } return even(x, 0.03); },
    buoy: (r) => { const x = secs(1.1); ring(x, 0, 285, 0.05, 1, 215, 0.02); ring(x, 0, 640, 0.02, 0.4); puff(x, 0, r, { f: 1400, tau: 0.008, g: 0.5 }); ship(x, 0.03, 830, 0.2, 0.25); ship(x, 0.24, 830, 0.12, 0.22); return even(x, 0.05); },
    plank: (r) => { const x = secs(0.7); for (const [t, f, g] of [[0, 520, 1], [0.05, 690, 0.6], [0.12, 470, 0.5], [0.2, 610, 0.36], [0.27, 760, 0.25], [0.35, 540, 0.17], [0.42, 660, 0.1]]) wood(x, t, f * (0.94 + 0.12 * r()), g, r); return even(x, 0.04); },
    pin: (r) => { const x = secs(0.42); wood(x, 0, 1020, 1, r, 1); wood(x, 0.035 + 0.02 * r(), 1180, 0.45, r, 1); wood(x, 0.11 + 0.04 * r(), 940, 0.24, r, 1); return even(x, 0.03); },
    ball: (r) => { const x = secs(0.6); ring(x, 0, 165, 0.085, 1, 88, 0.05, 0.003); ring(x, 0, 262, 0.05, 0.45, 150, 0.05, 0.003); ring(x, 0, 415, 0.045, 0.42, 300, 0.05, 0.002); ring(x, 0, 690, 0.022, 0.24, 520, 0.04, 0.002); puff(x, 0, r, { f: 1100, kind: "low", a: 0.002, tau: 0.02, g: 0.7 }); return even(x, 0.05); },
    ding: (r) => { const x = secs(0.8); bar(x, 0, D5, 1, r, 0.22); ring(x, 0, D6, 0.1, 0.16); return even(x, 0.04); },
    link: (r) => { const x = secs(0.3); bar(x, 0, A5, 1, r, 0.09); return even(x); },
    bank: (r) => { const x = secs(1); [D5, Fs5, A5, D6].forEach((f, i) => bar(x, i * 0.062, f, 0.7 + i * 0.1, r, 0.2)); ring(x, 0.19, D6 * 2, 0.16, 0.16); return even(x, 0.05); },
    find: () => { const x = secs(2); [D5, A5, B5, Fs6].forEach((f, i) => vibe(x, i * 0.11, f, 0.7, 0.42)); [D7, A6, D7 * 1.125, D7].forEach((f, i) => ring(x, 0.45 + i * 0.09, f, 0.09, 0.12)); return even(x, 0.08); },
    near: () => { const x = secs(0.3); vibe(x, 0, A5, 1, 0.05); return even(x); },
    begin: () => { const x = secs(1); vibe(x, 0, A4, 0.8, 0.16); vibe(x, 0.13, D5, 1, 0.22); return even(x, 0.04); },
    /* the item boxes (js/kartItems.js): a lid coming off with a run of bars; what is in it; and what each one does */
    ibox: (r) => { const x = secs(1.1); for (const [t, f, g] of [[0, 330, 0.7], [0.03, 520, 0.4], [0.08, 410, 0.25]]) wood(x, t, f, g, r); [A4, D5, A5, D6].forEach((f, i) => bar(x, 0.07 + i * 0.05, f, 0.5 + i * 0.12, r, 0.2)); return even(x, 0.05); },
    igot: (r) => { const x = secs(1.3); [D5, A5, D6].forEach((f, i) => vibe(x, i * 0.09, f, 0.7 + 0.1 * i, 0.26)); bar(x, 0.18, D6, 0.4, r, 0.2); ring(x, 0.27, D7, 0.12, 0.14); return even(x, 0.05); },
    iring: (r) => { const x = secs(1.2); ring(x, 0, 130, 0.07, 1, 330, 0.05, 0.004); ring(x, 0.09, 190, 0.05, 0.6, 390, 0.05, 0.004); puff(x, 0, r, { f: 900, kind: "low", a: 0.002, tau: 0.03, g: 0.6 }); ship(x, 0.13, A5, 0.42, 0.34); return even(x, 0.06); },
    ipuff: (r) => { const x = secs(0.7); ring(x, 0, 96, 0.07, 1, 52, 0.05); puff(x, 0, r, { f: 520, to: 1500, slide: 0.05, q: 0.6, a: 0.006, tau: 0.06, g: 1.2 }); puff(x, 0.04, r, { f: 2400, to: 900, slide: 0.16, q: 0.6, a: 0.02, tau: 0.11, g: 0.9 }); wood(x, 0.01, 300, 0.3, r); return even(x, 0.05); },
    iline: (r) => { const x = secs(1); for (let i = 0; i < 11; i++) wood(x, 0.012 + 0.3 * (i / 11) ** 1.25, 900 + 40 * i, 0.3 + 0.03 * i, r, 1); ring(x, 0.33, 98, 0.24, 0.9, 146, 0.05, 0.003); ring(x, 0.33, 293, 0.16, 0.5, 440, 0.05, 0.003); ring(x, 0.33, 590, 0.08, 0.25, 880, 0.05, 0.003); puff(x, 0.33, r, { f: 1500, tau: 0.02, g: 0.5 }); return even(x, 0.06); },
    isail: (r) => { const x = secs(1.4); puff(x, 0, r, { f: 1300, to: 420, kind: "low", a: 0.0008, tau: 0.03, g: 1.3 }); puff(x, 0.09, r, { f: 1700, to: 600, kind: "low", a: 0.001, tau: 0.024, g: 0.9 }); puff(x, 0.05, r, { f: 420, to: 1800, slide: 0.4, q: 0.8, a: 0.2, hold: 0.2, tau: 0.26, g: 0.8 }); ring(x, 0.02, 82, 0.09, 0.7, 60, 0.05); return even(x, 0.08); },
    beep: () => { const x = secs(0.34); sing(x, 0, 0.26, () => D5, (u) => Math.min(1, u * 28) * Math.min(1, (1 - u) * 5), cycle([1, 0.42, 0.16, 0.12])); return even(x, 0.03); },
    start: (r) => { const x = secs(0.95); for (const [f, g] of [[D6, 1], [A5, 0.6], [D5, 0.5]]) sing(x, 0, 0.8, () => f, (u) => g * Math.min(1, u * 60) * (1 - u) ** 1.2, cycle([1, 0.42, 0.16, 0.12])); puff(x, 0, r, { f: 4000, q: 0.6, tau: 0.05, g: 0.3 }); return even(x, 0.04); },
    lap: () => { const x = secs(2); ship(x, 0, A5, 0.9, 0.32); ship(x, 0.2, A5, 1, 0.42); return even(x, 0.12); },
    up: () => { const x = secs(1); vibe(x, 0, D5, 0.7, 0.13); vibe(x, 0.085, E5, 0.8, 0.13); vibe(x, 0.17, A5, 1, 0.2); return even(x, 0.04); },
    down: () => { const x = secs(0.8); vibe(x, 0, A4, 0.9, 0.12); vibe(x, 0.12, D4, 1, 0.2); return even(x, 0.04); },
    wrong: () => { const x = secs(1); vibe(x, 0, D5, 0.9, 0.16); vibe(x, 0.24, A4, 0.9, 0.24); return even(x, 0.04); },
    rescue: (r) => { const x = secs(1); puff(x, 0, r, { f: 500, to: 2400, slide: 0.25, q: 1, a: 0.08, tau: 0.13, g: 0.5 }); ring(x, 0.02, 230, 0.18, 0.7, 640, 0.18, 0.02); vibe(x, 0.42, D5, 0.6, 0.1); vibe(x, 0.52, A5, 0.6, 0.1); return even(x, 0.05); },
    miss: () => { const x = secs(0.6); vibe(x, 0, D4 * 1.125, 1, 0.09); vibe(x, 0.13, D4, 0.9, 0.12); return even(x, 0.04); },
    horn0: () => { const x = secs(0.52), T = cycle([0.5, 0.9, 1, 0.8, 0.5, 0.35, 0.2, 0.12]); for (const [t, l] of [[0, 0.13], [0.19, 0.27]]) for (const c of [1, 1.007]) sing(x, t, l, (u) => 370 * c * (1 - 0.03 * Math.exp(-u * 14)), (u) => 0.5 * Math.min(1, u * l * 90) * Math.min(1, (1 - u) * l * 40), T); return even(strain(x, "low", 2300), 0.03); },
    horn2: (r) => { const x = secs(1.3); for (const t0 of [0, 0.34]) for (let i = 0; i < 6; i++) { const t = t0 + i * 0.034; for (const [m, k] of [[1, 1], [1.007, 0.6], [2.71, 0.35], [4.6, 0.12]]) ring(x, t, 2093 * m, 0.13, 0.35 * k * (i ? 0.8 : 1), undefined, 0.04, 0.0006); puff(x, t, r, { f: 4200, tau: 0.003, g: 0.2 }); } return even(x, 0.08); },
    gull1: () => gull([[0, 0.34], [0.42, 0.26], [0.74, 0.22], [1.02, 0.2]], 1), gull2: () => gull([[0, 0.5], [0.62, 0.3]], 0.9), gull3: () => gull([[0, 0.17], [0.23, 0.17], [0.46, 0.18], [0.7, 0.42]], 1.12),
    bird1: () => birds((x) => { wee(x, 0, 0.34, 3900, 3850, 1); wee(x, 0.42, 0.42, 3300, 3260, 0.9); }), bird2: () => birds((x) => { for (let i = 0; i < 11; i++) wee(x, i * 0.062, 0.045, 4500, 3700, 0.5 + 0.05 * i); }),
    bird3: () => birds((x) => { for (const [t, l, a, b] of [[0, 0.12, 2700, 3300], [0.16, 0.1, 3400, 2900], [0.3, 0.16, 2500, 3100], [0.5, 0.09, 3300, 3700], [0.62, 0.2, 3000, 2500]]) wee(x, t, l, a, b, 0.9); }), bird4: () => birds((x) => { for (const t of [0, 0.19, 0.38, 0.66]) wee(x, t, 0.06, 5200, 3600, 0.8); }),
    bird5: () => birds((x) => { wee(x, 0, 0.1, 2400, 2900, 0.7); for (let i = 0; i < 6; i++) wee(x, 0.16 + i * 0.085, 0.06, 3500 - i * 150, 4000 - i * 170, 0.85 - i * 0.08); }),
};
const pins = (r) => { const x = secs(1.5); puff(x, 0, r, { f: 1500, q: 0.6, a: 0.0006, tau: 0.03, g: 0.7 }); for (let i = 0; i < 34; i++) { const t = 0.9 * r() ** 2.1, g = 0.9 * Math.exp(-t * 2.6) * (0.35 + 0.65 * r()); wood(x, t, 820 + 620 * r(), g, r, 1); } return even(x, 0.08); };
function gull(calls, k) { const x = secs(1.5), T = cycle([1, 0.75, 0.6, 0.34, 0.2, 0.1]); for (const [t, l] of calls) sing(x, t, l, (u) => k * (u < 0.22 ? mix(880, 1290, u / 0.22) : mix(1290, 800, ((u - 0.22) / 0.78) ** 0.8)), (u) => 0.6 * Math.min(1, u * 12) * (1 - u) ** 0.7, T); strain(x, "band", 1900, 0.6); return even(room(x, 0.6, 2400), 0.15); }
function birds(sung) { const x = secs(1.25); sung(x); return even(room(x, 0.7, 5000), 0.15); }
const wee = (x, t, l, a, b, g) => sing(x, t, l, (u) => mix(a, b, u) * (1 + 0.012 * Math.sin(u * l * 170)), (u) => g * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7, WHISTLE);
const WHISTLE = cycle([1, 0.06, 0.03]);
/** The long ones, a piece at a time so nothing waits for them: people cheering, and two medals' worth of bells. */
export const SLOW = {
    *cheer(r) { const x = secs(2.1); for (let i = 0; i < 16; i++) { shout(x, 0.02 + 0.22 * r(), 1.1 + 0.6 * r(), i % 3 ? 210 + 210 * r() : 120 + 70 * r(), 0.32, r); if (i % 2) yield; } puff(x, 0, r, { f: 1300, q: 0.5, a: 0.18, hold: 0.5, tau: 0.35, g: 0.5 }); yield; for (let i = 0; i < 46; i++) clap(x, 0.25 + 1.55 * r(), 0.35 * r() + 0.1, r); yield; return even(room(x, 0.4), 0.35); },
    *strike(r) { const x = secs(2); x.set(pins(r)); yield; [D5, A5, D6, Fs6].forEach((f, i) => glass(x, 0.42 + i * 0.075, f, 0.26, 0.2, r)); return even(x, 0.1); },
    *finish(r) { const x = secs(2.6); ship(x, 0, D5 * 1.5, 0.7, 0.35); ship(x, 0.17, D5 * 1.5, 0.7, 0.35); ship(x, 0.4, D6, 0.9, 0.6); yield; for (let i = 0; i < 12; i++) { shout(x, 0.3 + 0.25 * r(), 1.2 + 0.6 * r(), i % 3 ? 210 + 190 * r() : 125 + 70 * r(), 0.13, r); if (i % 2) yield; } for (let i = 0; i < 34; i++) clap(x, 0.5 + 1.7 * r(), 0.16 * r() + 0.04, r); yield; return even(x, 0.4); },
    *final(r) { const x = secs(1.5); brass(x, 0, D4 * 1.5, 0.11, 0.9, r); brass(x, 0.13, D4 * 1.5, 0.11, 0.9, r); brass(x, 0.26, D5, 0.2, 1, r); yield; brass(x, 0.48, D5 * 1.5, 0.62, 1, r); yield; brass(x, 0.48, D5, 0.62, 0.7, r); yield; return even(room(x, 0.35), 0.1); },
    *horn1(r) { const x = secs(1.5); brass(x, 0, 146.83, 1.15, 1, r); yield; brass(x, 0.015, 220, 1.12, 0.8, r); yield; puff(x, 0, r, { f: 500, q: 0.7, a: 0.05, hold: 0.9, tau: 0.05, g: 0.12 }); return even(room(strain(x, "low", 1500), 0.4, 1400), 0.12); },
    *medal(r) { const x = secs(2.4); [D5, Fs5, A5].forEach((f, i) => vibe(x, i * 0.13, f, 0.6, 0.35)); yield; for (const f of [D5, A5, D6, Fs6]) vibe(x, 0.44, f, 0.5, 0.55); yield; for (let i = 0; i < 9; i++) ring(x, 0.5 + i * 0.07, [D7, A6, D7 * 1.26, D7 * 1.5][i % 4], 0.07, 0.09 * (1 - i / 12)); return even(room(x, 0.25), 0.15); },
};

/* ---------- what goes on and on ---------- */
/** The same shake again and again: planks, a curb, cobbles. */
function rattle(sec, per, r, hit) { const x = secs(sec + 0.25), n = Math.floor((sec + 0.25) * per); for (let i = 0; i < n; i++) hit(x, Math.min(sec + 0.2, (i + 0.25 * r()) / per), 0.6 + 0.4 * r()); return x; }
const hiss = (s, r, f, q, kind = "band", g = 1) => { const x = secs(s); puff(x, 0, r, { f, q, kind, a: 0.0001, hold: s, tau: 1, g }); return x; };
const add = (a, b, k = 1) => { for (let i = 0; i < a.length; i++) a[i] += (b[i] || 0) * k; return a; };
/** A note that never changes. */
const tone = (x, f, g, ph = f) => { const w = (TAU * f) / RATE, c = 2 * Math.cos(w); let y2 = Math.sin(ph - w) * g, y1 = Math.sin(ph) * g; for (let i = 0; i < x.length; i++) { x[i] += y1; const y = c * y1 - y2; y2 = y1; y1 = y; } };
/** Louder and softer, unevenly, about `per` times a second. */
const uneven = (x, r, per, deep) => { let a = 1, b = 1, u = 1; const w = Math.round(RATE / per); for (let i = 0; i < x.length; i++) { if (!(i % w)) { a = b; b = 1 - deep * r(); } u = (i % w) / w; x[i] *= mix(a, b, u * u * (3 - 2 * u)); } return x; };
export const LOOPS = {
    air: (r) => { const n = Math.round(RATE * 2.3), x = new Float32Array(n + 8000); let p = 0; for (let i = 0; i < x.length; i++) { const w = r() * 2 - 1; p += (w - p) * 0.05; x[i] = w * 0.5 + p * 1.6; } return round(x); },   // the plain noise that the wind, the engine's breath and the boost are cut from
    // rolling
    asphalt: (r) => { const x = hiss(1.6, r, 420, 0.6, "low"); add(x, hiss(1.6, r, 1500, 0.6), 0.22); return round(x); },
    dirt: (r) => { const x = hiss(1.9, r, 620, 0.7); grit(x, r, 420, 380, 2100, 0.0022, 1.1); add(x, hiss(1.9, r, 190, 0.7, "low"), 0.9); return round(uneven(x, r, 14, 0.5)); },
    wood: (r) => round(add(rattle(1.75, 21, r, (x, t, g) => { ring(x, t, 132 + 22 * r(), 0.016, g); ring(x, t, 268 + 30 * r(), 0.012, g * 0.7); ring(x, t, 560 + 80 * r(), 0.006, g * 0.35); puff(x, t, r, { f: 900, tau: 0.004, g: g * 0.5 }); }), hiss(2, r, 500, 0.6, "low"), 0.18)),
    stone: (r) => round(add(rattle(1.5, 30, r, (x, t, g) => { ring(x, t, 160 + 60 * r(), 0.008, g); puff(x, t, r, { f: 900 + 500 * r(), tau: 0.0035, g: g * 0.5 }); }), hiss(1.75, r, 600, 0.6, "low"), 0.35)),
    curb: (r) => round(strain(rattle(1.5, 42, r, (x, t, g) => { ring(x, t, 175, 0.007, g, 120, 0.01); puff(x, t, r, { f: 700, tau: 0.004, g: g * 0.7 }); }), "low", 1500)),
    grass: (r) => { const x = hiss(1.9, r, 2300, 0.55); add(x, hiss(1.9, r, 260, 0.7, "low"), 0.7); return round(uneven(x, r, 17, 0.75)); },
    sand: (r) => { const x = hiss(1.8, r, 3100, 0.5); add(x, hiss(1.8, r, 330, 0.6, "low"), 1.1); return round(uneven(x, r, 8, 0.4)); },
    rock: (r) => { const x = rattle(1.75, 17, r, (y, t, g) => { ring(y, t, 105 + 50 * r(), 0.02, g * r()); puff(y, t, r, { f: 700 + 600 * r(), tau: 0.006, g: g * 0.6 * r() }); }); grit(x, r, 260, 400, 1700, 0.0025, 0.5); return round(add(x, hiss(2, r, 380, 0.6, "low"), 0.3)); },
    water: (r) => { const x = hiss(1.9, r, 1700, 0.45); for (let i = 0; i < 46; i++) { const f = 350 + 900 * r(); ring(x, 1.8 * r(), f, 0.014, 0.35 * r(), f * 1.6, 0.03); } return round(uneven(x, r, 9, 0.6)); },
    // sliding
    squeal: (r) => { // rubber on asphalt: two soft notes that rub against each other, never still, with the top taken off
        const x = secs(2.2), T = cycle([1, 0.3, 0.16, 0.05]); let a = 0, b = 0; const na = [], nb = []; for (let i = 0; i <= 160; i++) { a += (r() * 2 - 1 - a) * 0.3; b += (r() * 2 - 1 - b) * 0.24; na.push(a); nb.push(b); } const at = (l, u) => { const v = u * 159, i = v | 0; return mix(l[i], l[i + 1], v - i); };
        sing(x, 0, 2.2, (u) => 742 * (1 + 0.05 * at(na, u)), (u) => 0.5 + 0.35 * at(nb, u), T); sing(x, 0, 2.2, (u) => 1003 * (1 + 0.06 * at(nb, u)), (u) => 0.26 + 0.24 * at(na, u), T); add(x, hiss(2.2, r, 1100, 0.7), 0.6); return round(strain(x, "low", 2100)); },
    gravel: (r) => { const x = hiss(1.8, r, 900, 0.6); grit(x, r, 900, 500, 3400, 0.0016, 1.2); add(x, hiss(1.8, r, 170, 0.8, "low"), 1.1); return round(uneven(x, r, 18, 0.5)); },
    creak: (r) => { const x = rattle(1.7, 27, r, (y, t, g) => { ring(y, t, 300 + 60 * r(), 0.01, g); puff(y, t, r, { f: 1300, tau: 0.004, g: g * 0.5 }); }); sing(x, 0, 1.95, (u) => 505 * (1 + 0.04 * Math.sin(u * 61) + 0.03 * Math.sin(u * 141)), () => 0.26, cycle([1, 0.4, 0.2])); return round(strain(x, "low", 2400)); },
    spray: (r) => { const x = hiss(1.8, r, 3400, 0.4); add(x, hiss(1.8, r, 420, 0.7, "low"), 0.8); return round(uneven(x, r, 12, 0.55)); },
    swish: (r) => { const x = hiss(1.8, r, 2700, 0.6); grit(x, r, 240, 1700, 4200, 0.0012, 0.4); add(x, hiss(1.8, r, 300, 0.7, "low"), 0.6); return round(uneven(x, r, 11, 0.8)); },
    // the drift's charge: one low note with a slow throb, whole waves only, so it needs no blending; js/kartSound.js plays it faster and higher as the charge grows
    hum: () => { const x = secs(2); for (const [f, g] of [[147, 1], [294, 0.55], [441, 0.42], [588, 0.24], [735, 0.1], [882, 0.08]]) tone(x, f, g); const t = new Float32Array(x.length); tone(t, 7, 0.38, Math.PI / 2); for (let i = 0; i < x.length; i++) x[i] *= 0.62 + t[i]; return flat(x); },
    // the boost: a small turbine
    turbine: (r) => { const x = secs(1); for (const [f, g] of [[620, 0.6], [622, 0.4], [1240, 0.32], [1866, 0.16], [310, 0.4]]) tone(x, f, g); const t = new Float32Array(x.length); tone(t, 23, 0.14, 0); for (let i = 0; i < x.length; i++) x[i] *= 0.86 + t[i]; const h = round(hiss(1.25, r, 1300, 1.1)); return flat(add(x, h, 4)); },
    // somebody else's engine, from outside: 100 beats a second, no two quite alike
    rival: (r) => { const n = 320, B = 80, x = new Float32Array(n * B), g = Array.from({ length: B }, (_, i) => (i % 2 ? 0.84 : 1) * (0.93 + 0.14 * r())); for (let b = 0; b < B; b++) for (let i = 0; i < n * 2; i++) { const u = i / n; x[(b * n + i) % x.length] += g[b] * Math.min(1, u * 9) * Math.exp(-3.1 * u) * (Math.sin(TAU * (1.35 * u + 0.5 * u * u)) + 0.4 * Math.sin(TAU * 3.7 * u + 0.7)) * Math.min(1, (2 - u) * 3); } return flat(strain(strain(x, "low", 2400), "high", 60)); },
};
/** The sea at a beach: three waves of different size, each one builds, falls and draws back. Both ears; half the numbers a second (js/kartSound.js knows). */
export function* surf(r) {
    const R = RATE / 2, len = 13, n = len * R, out = []; for (let c = 0; c < 2; c++) {
        const x = new Float32Array(n), m = R * 0.4, tail = new Float32Array(m); let l1 = 0, l2 = 0, h = 0; const waves = [[0.6 + 0.15 * c, 5.2, 0.9], [5.1 - 0.1 * c, 4.6, 0.6], [8.9 + 0.2 * c, 5, 1]];
        const swell = (t) => { let v = 0; for (const [a, w, g] of waves) for (const q of [t, t + len]) { const u = (q - a) / w; if (u > 0 && u < 1) v = Math.max(v, g * (u < 0.34 ? (u / 0.34) ** 2 : Math.exp(-(u - 0.34) * 4.2) * Math.min(1, (1 - u) * 6))); } return v; };
        for (let i = 0; i < n + m; i++) { if (i % 40000 === 39999) yield; const e = i & 63 ? h : (h = swell((i / R) % len)), w = r() * 2 - 1, k = 0.05 + 0.5 * e; l1 += (w - l1) * k; l2 += (l1 - l2) * k; const v = l2 * (0.25 + 1.1 * e) + (w - l1) * 0.09 * e * e; if (i < n) x[i] = v; else tail[i - n] = v; }
        for (let i = 0; i < m; i++) { const u = ((i / m) * Math.PI) / 2; x[i] = x[i] * Math.sin(u) + tail[i] * Math.cos(u); } let lp = 0; for (let i = 0; i < n; i++) { lp += (x[i] - lp) * 0.012; x[i] -= lp; } out.push(flat(x)); yield;
    } return out;
}

/* ---------- the band ----------
   Each instrument: a few notes, near enough together that the ones between can be had by playing them a little faster or slower. gain and pan: its place in the band; rel: how long a note takes to stop. */
const NOTES = (from, to, by) => { const l = []; for (let m = from; m <= to; m += by) l.push(m); return l; };
const peak = (x, k = 0.9) => { let t = 0; for (const v of x) t = Math.max(t, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= k / (t || 1); const b = Math.min(x.length, 640); for (let i = 0; i < b; i++) x[x.length - 1 - i] *= i / b; for (let i = 0; i < 16; i++) x[i] *= i / 16; return Int16Array.from(x, (v) => Math.round(v * 32767)); };   // whole numbers: half the memory
export function* KIT(r) {
    const kit = {}, put = (id, more, notes, make) => { kit[id] = { list: [], ...more }; return (function* () { for (const m of notes) { kit[id].list.push({ base: m, x: peak(make(hz(m), m)) }); yield; } })(); }, drum = (id, gain, pan, x) => { kit[id] = { list: [{ base: 0, x: peak(x) }], gain, pan, rel: 0.02, drum: true }; };
    yield* put("marimba", { gain: 0.4, pan: 0.18, rel: 0.12 }, NOTES(55, 91, 6), (f) => { const x = secs(clamp(520 / f, 0.5, 1.4)); bar(x, 0, f, 1, r, 0.3); return room(x, 0.3); });
    yield* put("twang", { gain: 0.42, pan: -0.22, rel: 0.09 }, NOTES(38, 80, 6), (f, m) => { let x = pluck(f, 1.5, r, { soft: 0.12, pick: 0.13, keep: m < 52 ? 0.9975 : m < 66 ? 0.996 : 0.993, damp: 0.34 }); const w = x.slice(); strain(w, "band", 2300, 0.9); add(x, w, 1.1); drive(x, 1.5); strain(x, "low", 4600); return room(x, 0.75, 3000); });   // a surf guitar: bright, by the bridge, in a tank of springs
    yield* put("chick", { gain: 0.44, pan: 0.42, rel: 0.02 }, NOTES(50, 80, 6), (f) => { const x = pluck(f, 0.22, r, { soft: 0.2, pick: 0.2, keep: 0.972 }); strain(x, "high", 420); for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-i / (0.05 * RATE)); return x; });
    yield* put("bass", { gain: 0.5, pan: 0, rel: 0.05 }, NOTES(28, 52, 6), (f) => { const x = secs(1.5); [1, 0.72, 0.5, 0.34, 0.24, 0.16, 0.1, 0.06].forEach((g, h) => ring(x, 0, f * (h + 1), 0.62 / (1 + h * 0.55), g, undefined, 0.04, 0.003)); puff(x, 0, r, { f: 900, tau: 0.005, g: 0.35 }); return drive(x, 0.75); });
    yield* put("organ", { gain: 0.15, pan: -0.34, rel: 0.05 }, NOTES(52, 88, 6), (f) => { const x = secs(2.7), T = cycle([1, 0.62, 0.42, 0.3, 0, 0.16, 0, 0.12]); for (const c of [0.9978, 1.0022]) sing(x, 0, 2.7, (u) => f * c * (1 + 0.004 * Math.sin(u * 2.7 * 38)), (u) => 0.5 * Math.min(1, u * 330), T); return strain(x, "low", 3200); });
    yield* put("whistle", { gain: 0.21, pan: 0.05, rel: 0.09 }, NOTES(64, 88, 4), (f) => { const L = 2.4, x = secs(L); sing(x, 0, L, (u) => f * (1 - 0.035 * Math.exp(-u * L * 26)) * (1 + 0.0062 * Math.min(1, Math.max(0, u * L - 0.16) * 5) * Math.sin(u * L * 34)), (u) => Math.min(1, u * L * 28) * (0.92 + 0.08 * Math.sin(u * L * 34 + 1)), cycle([1, 0.07, 0.025])); puff(x, 0, r, { f, q: 7, a: 0.03, hold: L, tau: 1, g: 0.12 }); return room(x, 0.4); });
    yield* put("brass", { gain: 0.3, pan: -0.1, rel: 0.07 }, NOTES(56, 86, 6), (f) => { const x = secs(1.8); brass(x, 0, f, 1.75, 1, r); return room(strain(x, "low", 3600), 0.3); });
    yield* put("vibes", { gain: 0.3, pan: 0.24, rel: 0.2 }, NOTES(59, 89, 6), (f) => { const x = secs(2.2); vibe(x, 0, f, 1, 0.6); return room(x, 0.3); });
    yield* put("pipes", { gain: 0.3, pan: 0, rel: 0.05 }, NOTES(45, 87, 6), (f) => { const x = secs(1.3); sing(x, 0, 1.3, (u) => f * (1 + 0.005 * Math.sin(u * 1.3 * 40)), (u) => Math.min(1, u * 40), cycle([1, 0.5, 0.45, 0.16, 0.14, 0.06])); puff(x, 0, r, { f: f * 3, q: 3, tau: 0.015, g: 0.5 }); return x; });
    let x = secs(0.4); ring(x, 0, 158, 0.095, 1, 50, 0.026); puff(x, 0, r, { f: 2600, kind: "low", a: 0.0004, tau: 0.004, g: 0.5 }); drum("kick", 0.76, 0, x);
    x = secs(0.42); ring(x, 0, 212, 0.045, 0.7, 184, 0.02); ring(x, 0, 331, 0.03, 0.35); puff(x, 0, r, { f: 3300, q: 0.5, a: 0.0005, tau: 0.055, g: 0.9 }); drum("snare", 0.56, 0.04, room(x, 0.5)); yield;
    x = secs(0.12); puff(x, 0, r, { f: 8200, kind: "high", a: 0.0004, tau: 0.016, g: 1 }); drum("hat", 0.26, 0.3, x); x = secs(0.4); puff(x, 0, r, { f: 7600, kind: "high", a: 0.0006, tau: 0.075, g: 1 }); drum("open", 0.17, 0.3, x); x = secs(0.14); puff(x, 0, r, { f: 6200, q: 1.1, a: 0.022, tau: 0.018, g: 1 }); drum("shaker", 0.24, -0.4, x);
    x = secs(0.22); for (const f of [5200, 6700, 8100, 9600]) ring(x, 0, f * (0.98 + 0.04 * r()), 0.03, 0.3); puff(x, 0, r, { f: 7400, q: 0.8, a: 0.003, tau: 0.022, g: 0.8 }); drum("tamb", 0.24, -0.5, x); x = secs(0.12); ring(x, 0, 1180, 0.016, 1); ring(x, 0, 1890, 0.009, 0.5); drum("block", 0.3, 0.55, x); yield;
    x = secs(0.5); ring(x, 0, 235, 0.1, 1, 168, 0.05); puff(x, 0, r, { f: 1300, tau: 0.01, g: 0.4 }); drum("tomh", 0.42, 0.3, room(x, 0.4)); x = secs(0.55); ring(x, 0, 172, 0.12, 1, 112, 0.05); puff(x, 0, r, { f: 1000, tau: 0.012, g: 0.4 }); drum("toml", 0.48, -0.25, room(x, 0.4)); x = secs(0.3); for (const t of [0, 0.011, 0.021]) puff(x, t, r, { f: 1250, q: 1, a: 0.0005, tau: t > 0.02 ? 0.05 : 0.006, g: 0.8 }); drum("clap", 0.2, 0.15, room(x, 0.3)); yield;
    x = secs(1.7); puff(x, 0, r, { f: 5200, kind: "high", a: 0.001, tau: 0.42, g: 0.8 }); for (let i = 0; i < 8; i++) ring(x, 0, 2700 + 5600 * r(), 0.3, 0.06); drum("crash", 0.24, 0.35, x); return kit;
}
