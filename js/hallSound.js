/* ==========================================
   Anchor Board — the Arcade hall's sound (Dec 23 2026, QUEUE 355). Eddie: "Make it more immersive ... the sounds".
   Footsteps that sound like what is underfoot (tile in the hall, wood on the dock, stone on the square, sand on the beach), and outside the front door: waves that swell
   and fall back, wind that comes in gusts, a gull now and then, a far buoy bell, a fish's splash, and a soft chime as each arch lantern lights. Heard a little through
   a door to the square when it is open, all of it when you are out there; the waves grow as you walk down to the dock (Dec 24, QUEUE 375).

   All of it is made here with Web Audio from noise and a few tones, the way games make procedural sound: no sound files, nothing to download.
   It follows the site's one sound switch (soundOn / setSound in js/hubCelebrate.js, also in the hall's Comfort sheet). While it is off there is no AudioContext at
   all, and one only starts after the student has clicked or pressed a key (browsers ask for that). It is meant for a room of Chromebooks: quiet, nothing on a beat,
   and a ceiling at the very end keeps everything under about -3 dBFS whatever overlaps.

   makeRig(ac): the instrument, on any audio context (tools can render it offline and measure it).
   makeSound(): what the hall uses: { set(where, out, sea), step(kind, k), hear(what, k), rest(on), sync(), end() }.
     rest(true): the hall sleeps (a game or a room has the page), so nothing is heard until rest(false). A tab nobody is looking at is silent too.
     where: "hall" | "town" | "ward"; out: 0..1, how much of the outside can be heard (1 outside, a little through an open door); sea: 0..1, how near the water you are.
========================================== */
import { soundOn } from "./hubCelebrate.js?v=4";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (a, b) => a + Math.random() * (b - a);

/** What each kind of ground sounds like underfoot: a filtered burst of noise (Hz, Q, seconds, loudness) and a low knock under it (Hz, seconds, loudness). */
const FEET = {
    tile: { f: 3200, q: 1.4, s: 0.045, g: 0.09, knock: [150, 0.05, 0.05] },
    wood: { f: 950, q: 1.1, s: 0.07, g: 0.11, knock: [118, 0.09, 0.16] },
    stone: { f: 2100, q: 1.2, s: 0.05, g: 0.08, knock: [170, 0.05, 0.06] },
    sand: { f: 2600, q: 0.6, s: 0.14, g: 0.06, knock: [90, 0.06, 0.03] },
    carpet: { f: 600, q: 0.7, s: 0.08, g: 0.05, knock: [100, 0.06, 0.04] },
};

export function makeRig(ac) {
    const out = ac.createDynamicsCompressor(); out.threshold.value = -9; out.knee.value = 6; out.ratio.value = 12; out.attack.value = 0.003; out.release.value = 0.25;
    const top = ac.createGain(); top.gain.value = 0.7; out.connect(top); top.connect(ac.destination);
    const noise = (() => { const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = 0.97 * p + 0.03 * w; d[i] = w * 0.5 + p * 2.2; } return b; })();   // white with some pink in it
    const loop = () => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 1.9); return s; };
    const pan = (v) => { const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = clamp(v, -1, 1); return p; };

    // outside: one bus, faded by how much of the outside can be heard
    const air = ac.createGain(); air.gain.value = 0; air.connect(out);
    const wl = ac.createBiquadFilter(); wl.type = "lowpass"; wl.frequency.value = 700; wl.Q.value = 0.4; const wg = ac.createGain(); wg.gain.value = 0.04; const near = ac.createGain(); near.gain.value = 1; loop().connect(wl); wl.connect(wg); wg.connect(near); near.connect(air);   // the waves, and how near they are
    const bl = ac.createBiquadFilter(); bl.type = "bandpass"; bl.frequency.value = 420; bl.Q.value = 0.8; const bg = ac.createGain(); bg.gain.value = 0.015; loop().connect(bl); bl.connect(bg); bg.connect(air);   // the wind

    const blip = (dest, f0, f1, at, len, g, type = "sine") => { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len); e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(g, at + Math.min(0.02, len / 4)); e.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(e); e.connect(dest); o.start(at); o.stop(at + len + 0.05); };
    const burst = (dest, f, q, at, len, g, type = "bandpass") => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q; e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(g, at + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(fl); fl.connect(e); e.connect(dest); s.start(at, Math.random() * 1.5); s.stop(at + len + 0.05); };
    const bell = (dest, f, at, g, len = 2.4) => { for (const [m, k] of [[1, 1], [2.76, 0.4], [5.4, 0.18], [0.5, 0.25]]) blip(dest, f * m, f * m * 0.998, at, len / Math.sqrt(m), g * k); };

    let nextWave = 0, nextGust = 0, nextGull = rnd(4, 9), nextBell = rnd(8, 14), clock = 0;
    return {
        /** How much of the outside to hear, 0..1, eased over a moment. */
        outside(k) { air.gain.setTargetAtTime(clamp(k, 0, 1), ac.currentTime, 0.4); },
        /** How near the water is, 0 (up by the buildings) to 1 (on the dock). */
        shore(k) { near.gain.setTargetAtTime(0.4 + 0.6 * clamp(k, 0, 1), ac.currentTime, 0.6); },
        /** Call often: lines up the next wave, gust, gull and bell. It never plays on a beat. */
        tick(dt) {
            clock += dt; const t = ac.currentTime;
            if (clock >= nextWave) { const len = rnd(5.5, 9), up = len * rnd(0.3, 0.42), peak = rnd(0.07, 0.12); wg.gain.cancelScheduledValues(t); wg.gain.setValueAtTime(wg.gain.value, t); wg.gain.linearRampToValueAtTime(peak, t + up); wg.gain.linearRampToValueAtTime(0.03, t + len); wl.frequency.cancelScheduledValues(t); wl.frequency.setValueAtTime(wl.frequency.value, t); wl.frequency.linearRampToValueAtTime(rnd(1000, 1500), t + up); wl.frequency.linearRampToValueAtTime(520, t + len); nextWave = clock + len * rnd(0.86, 1); }
            if (clock >= nextGust) { const len = rnd(3, 8); bg.gain.setTargetAtTime(rnd(0.008, 0.035), t, len / 3); bl.frequency.setTargetAtTime(rnd(300, 720), t, len / 2); nextGust = clock + len; }
            if (clock >= nextGull) { const p = pan(rnd(-0.8, 0.8)), g = ac.createGain(); g.gain.value = rnd(0.012, 0.025); p.connect(g); g.connect(air); let at = t + 0.05; for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) { const f = rnd(1500, 1900); blip(p, f, f * 0.62, at, rnd(0.18, 0.32), 1, "triangle"); at += rnd(0.22, 0.38); } nextGull = clock + rnd(9, 22); }
            if (clock >= nextBell) { const p = pan(rnd(-0.6, 0.6)), g = ac.createGain(); g.gain.value = 0.008; p.connect(g); g.connect(air); bell(p, 523, t + 0.02, 1, 3.4); nextBell = clock + rnd(11, 20); }
        },
        step(kind, k = 1) { const f = FEET[kind] || FEET.tile, t = ac.currentTime + 0.005, g = f.g * (0.75 + 0.25 * k) * rnd(0.8, 1.1), p = pan(rnd(-0.12, 0.12)); p.connect(out); burst(p, f.f * rnd(0.88, 1.12), f.q, t, f.s * rnd(0.85, 1.15), g); const [hz, s, kg] = f.knock; blip(p, hz * rnd(0.9, 1.1), hz * 0.6, t, s, kg * (0.75 + 0.25 * k)); },
        /** A lantern lighting: a soft high chime. */
        ting(k = 1) { const t = ac.currentTime + 0.01; bell(out, rnd(1480, 1580), t, 0.02 * k, 1.6); },
        /** A fish back in the water, k: how near. */
        splash(k = 1) { const t = ac.currentTime + 0.01; burst(air, 900, 0.5, t, 0.45, 0.05 * k, "lowpass"); burst(air, 2400, 0.8, t + 0.03, 0.25, 0.025 * k); },
        end() { try { top.disconnect(); } catch { /* gone */ } },
    };
}

export function makeSound() {
    let ac = null, rig = null, want = { where: "hall", out: 0, sea: 1 }, last = 0, waiting = false, resting = false;
    const still = () => resting || document.hidden, hush = () => { if (!ac) return; if (still()) { if (ac.state === "running") ac.suspend().catch(() => {}); } else if (ac.state === "suspended") ac.resume().catch(() => {}); };
    document.addEventListener("visibilitychange", hush);
    const start = () => { if (rig || !soundOn()) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); rig = makeRig(ac); rig.outside(want.out); rig.shore(want.sea); last = performance.now(); } catch { ac = rig = null; } };
    const poke = () => { waiting = false; window.removeEventListener("pointerdown", poke, true); window.removeEventListener("keydown", poke, true); start(); hush(); };
    const ask = () => { if (waiting || rig) return; waiting = true; window.addEventListener("pointerdown", poke, true); window.addEventListener("keydown", poke, true); };
    const stop = () => { if (rig) rig.end(); if (ac) ac.close().catch(() => {}); ac = rig = null; };
    if (soundOn()) ask();
    return {
        /** Where the student is, and how much of the outside they can hear. Call every frame: it is cheap. */
        set(where, out, sea = 1) {
            want = { where, out, sea }; if (!rig) return; rig.outside(out); if (out > 0.01) rig.shore(sea); const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now; if (out > 0.01) rig.tick(dt);
            hush();
        },
        step(kind, k) { if (rig) rig.step(kind, k); },
        /** Something happened outside: "ting" (a lantern lit), "splash" (a fish), with how near, 0..1. */
        hear(what, k = 1) { if (!rig || want.out < 0.05) return; if (what === "ting") rig.ting(k * want.out); else if (what === "splash") rig.splash(k * want.out); },
        /** The site's sound switch changed: start or stop to match. Turning it on is itself a click, so the sound can start at once. */
        sync() { if (soundOn()) { if (!rig) poke(); } else stop(); },
        rest(on) { resting = !!on; hush(); },
        end() { document.removeEventListener("visibilitychange", hush); window.removeEventListener("pointerdown", poke, true); window.removeEventListener("keydown", poke, true); stop(); },
    };
}
