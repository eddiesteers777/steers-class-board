/* ==========================================
   Anchor Board — Harbor Gridiron's sounds, made on the spot (Dec 27 2026), the twin of js/kickSound.js: the snap, pads, a ball that whistles by, the kick, the post, a drum line, and a home crowd that gets loud.
   No files. on(): is sound on right now?
   makeSound(on) -> { play(name, v), crowd(0..1), stop() }   v: how hard (hit, kick, throw), how many blasts (whistle: 1, 2 or 3), else how loud.
========================================== */
export function makeSound(on) {
    let A = null, out = null, air = null, hum = null, dead = false; const up = () => { if (dead || !on()) return null; if (!A) { try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } out = A.createGain(); out.gain.value = 0.55; out.connect(A.destination); const b = (air = A.createBuffer(1, A.sampleRate * 2, A.sampleRate)).getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } if (A.state === "suspended") A.resume(); return A; };
    const puff = (f, len, vol, to = f, q = 0.9, at = 0, type = "bandpass") => { const t = A.currentTime + at, s = A.createBufferSource(), z = A.createBiquadFilter(), g = A.createGain(); s.buffer = air; z.type = type; z.Q.value = q; z.frequency.setValueAtTime(f, t); z.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(z).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02); };
    const tone = (f, len, vol, to = f, type = "sine", at = 0) => { const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); };
    /** One blast of the referee's whistle: two close notes that beat against each other, as a pea does. */
    const blow = (at, len) => { tone(2350, len, 0.06, 2420, "square", at); tone(2480, len, 0.045, 2400, "square", at); };
    const clamp = (v) => Math.max(0.05, Math.min(1, v));
    const S = {
        kick: (v) => { v = clamp(v); tone(120, 0.12, 0.3 + 0.4 * v, 48); puff(900, 0.06, 0.2 + 0.2 * v, 300); }, snap: () => { tone(210, 0.05, 0.2, 120); puff(1400, 0.05, 0.16, 600); }, touch: (v) => { tone(150, 0.05, 0.2 * clamp(v), 90); puff(1000, 0.04, 0.14 * clamp(v), 500); },
        whistle: (n) => { n = Math.max(1, Math.min(3, Math.round(n) || 1)); for (let i = 0; i < n; i++) blow(i * 0.3, i === n - 1 && n > 1 ? 0.55 : 0.22); },
        throw: (v) => { v = clamp(v); puff(700 + v * 700, 0.16 + v * 0.12, 0.16 + 0.2 * v, 2200 + v * 1200, 0.8); }, catch: (v) => { puff(1700, 0.035, 0.34 * clamp(v), 600); tone(190, 0.05, 0.24 * clamp(v), 110); }, whiff: () => puff(500, 0.16, 0.18, 1500, 0.7),
        /* pads: a crack on top of a thud, and a low boom under the big ones */
        hit: (v) => { v = clamp(v); puff(2300, 0.03, 0.12 + 0.3 * v, 900); puff(420, 0.13, 0.16 + 0.34 * v, 160); tone(110, 0.14, 0.18 + 0.36 * v, 48); if (v > 0.7) { tone(62, 0.34, 0.5 * v, 34); puff(240, 0.3, 0.3 * v, 90, 0.7, 0.02); } },
        cheer: (v) => { v = clamp(v); puff(900, 2.1, 0.38 * v, 700, 0.5); puff(1700, 1.4, 0.2 * v, 1200, 0.6, 0.08); puff(520, 2.4, 0.24 * v, 460, 0.7, 0.1); }, ooh: (v) => { for (const f of [262, 330, 392]) tone(f, 0.9, 0.045 * clamp(v), f * 0.72, "triangle"); puff(600, 0.9, 0.2 * clamp(v), 380, 0.7); },
        /** The drum line in the stands. 1: a short roll for a first down. More: a full cadence and a horn for a score. */
        drums: (n) => { const roll = n > 1 ? "X.xxX.x.X.xxX.X." : "X.xxX...", at = 0.105; [...roll].forEach((c, i) => { if (c === ".") return; puff(c === "X" ? 1500 : 2100, 0.07, c === "X" ? 0.2 : 0.11, 900, 1.2, i * at); if (c === "X") tone(98, 0.13, 0.26, 52, "sine", i * at); }); if (n > 1) [[262, 0], [330, 0.21], [392, 0.42], [523, 0.63]].forEach(([f, t], i) => { for (const k of [1, 1.005]) tone(f * k, i === 3 ? 0.8 : 0.24, 0.05, f * k, "sawtooth", 0.1 + t); }); },
        /** The home crowd stamps while the other team has the ball. */
        stamp: () => { [0, 0.3, 0.6].forEach((t, i) => { tone(i === 2 ? 74 : 88, 0.16, 0.2, 46, "sine", t); puff(260, 0.12, 0.13, 120, 0.8, t); }); },
        flip: () => puff(2600, 0.06, 0.12, 1400), button: () => tone(880, 0.05, 0.05), fire: () => { puff(500, 0.9, 0.4, 2400, 0.6); tone(220, 0.7, 0.12, 660, "sawtooth"); },
    };
    return {
        play(k, v = 1) { try { if (S[k] && up()) S[k](v); } catch (e) { /* no sound here */ } },
        crowd(h) { try { if (!on() || dead) { if (hum) hum.g.gain.value = 0; return; } if (!A) return; if (!hum) { const s = A.createBufferSource(), z = A.createBiquadFilter(), g = A.createGain(); s.buffer = air; s.loop = true; z.type = "bandpass"; z.frequency.value = 560; z.Q.value = 0.35; g.gain.value = 0; s.connect(z).connect(g).connect(out); s.start(); hum = { s, z, g }; } hum.g.gain.setTargetAtTime(0.018 + h * 0.1, A.currentTime, 0.35); hum.z.frequency.setTargetAtTime(480 + h * 440, A.currentTime, 0.5); } catch (e) { /* ok */ } },
        stop() { dead = true; try { if (A) A.close(); } catch (e) { /* ok */ } },
    };
}
