/* ==========================================
   Anchor Board — Harbor Kickoff's sounds, made on the spot (Dec 26 2026), the twin of js/hoopsSound.js: boots on the ball, the whistle, the net, the post, the boards, a crowd that gets louder.
   No files. on(): is sound on right now?
   makeSound(on) -> { play(name, v), crowd(0..1), stop() }   v: how hard (kick), how many blasts (whistle: 1, 2 or 3), else how loud.
========================================== */
export function makeSound(on) {
    let A = null, out = null, air = null, hum = null, dead = false; const up = () => { if (dead || !on()) return null; if (!A) { try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } out = A.createGain(); out.gain.value = 0.55; out.connect(A.destination); const b = (air = A.createBuffer(1, A.sampleRate * 2, A.sampleRate)).getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } if (A.state === "suspended") A.resume(); return A; };
    const puff = (f, len, vol, to = f, q = 0.9, at = 0, type = "bandpass") => { const t = A.currentTime + at, s = A.createBufferSource(), z = A.createBiquadFilter(), g = A.createGain(); s.buffer = air; z.type = type; z.Q.value = q; z.frequency.setValueAtTime(f, t); z.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(z).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02); };
    const tone = (f, len, vol, to = f, type = "sine", at = 0) => { const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); };
    /** One blast of the referee's whistle: two close notes that beat against each other, as a pea does. */
    const blow = (at, len) => { tone(2350, len, 0.06, 2420, "square", at); tone(2480, len, 0.045, 2400, "square", at); };
    const clamp = (v) => Math.max(0.05, Math.min(1, v));
    const S = {
        kick: (v) => { v = clamp(v); tone(150, 0.09 + v * 0.05, 0.22 + 0.42 * v, 55); puff(1500 + v * 900, 0.05, 0.1 + 0.22 * v, 500); }, touch: (v) => { tone(130, 0.05, 0.12 * clamp(v), 80); puff(800, 0.03, 0.06 * clamp(v), 400); },
        whistle: (n) => { n = Math.max(1, Math.min(3, Math.round(n) || 1)); for (let i = 0; i < n; i++) blow(i * 0.3, i === n - 1 && n > 1 ? 0.55 : 0.22); },
        net: (v) => { puff(2600, 0.34, 0.4 * clamp(v), 900, 0.7); puff(4800, 0.14, 0.18 * clamp(v), 2400, 0.8, 0.03); },
        post: (v) => { for (const [f, k] of [[523, 1], [1244, 0.6], [2093, 0.3]]) tone(f, 0.55, 0.2 * clamp(v) * k, f * 0.99, "triangle"); puff(1800, 0.04, 0.2 * clamp(v), 900); },
        board: (v) => { tone(92, 0.2, 0.45 * clamp(v), 50); puff(420, 0.12, 0.28 * clamp(v), 180); },
        cheer: (v) => { v = clamp(v); puff(900, 1.9, 0.34 * v, 700, 0.5); puff(1700, 1.3, 0.17 * v, 1200, 0.6, 0.08); puff(520, 2.1, 0.2 * v, 460, 0.7, 0.1); }, ooh: (v) => { for (const f of [262, 330, 392]) tone(f, 0.9, 0.045 * clamp(v), f * 0.72, "triangle"); puff(600, 0.9, 0.2 * clamp(v), 380, 0.7); },
        tackle: (v) => { puff(380, 0.14, 0.32 * clamp(v), 150); tone(105, 0.12, 0.3 * clamp(v), 55); }, button: () => tone(880, 0.05, 0.05), fire: () => { puff(500, 0.9, 0.4, 2400, 0.6); tone(220, 0.7, 0.12, 660, "sawtooth"); },
    };
    return {
        play(k, v = 1) { try { if (S[k] && up()) S[k](v); } catch (e) { /* no sound here */ } },
        crowd(h) { try { if (!on() || dead) { if (hum) hum.g.gain.value = 0; return; } if (!A) return; if (!hum) { const s = A.createBufferSource(), z = A.createBiquadFilter(), g = A.createGain(); s.buffer = air; s.loop = true; z.type = "bandpass"; z.frequency.value = 560; z.Q.value = 0.35; g.gain.value = 0; s.connect(z).connect(g).connect(out); s.start(); hum = { s, z, g }; } hum.g.gain.setTargetAtTime(0.016 + h * 0.08, A.currentTime, 0.35); hum.z.frequency.setTargetAtTime(480 + h * 440, A.currentTime, 0.5); } catch (e) { /* ok */ } },
        stop() { dead = true; try { if (A) A.close(); } catch (e) { /* ok */ } },
    };
}
