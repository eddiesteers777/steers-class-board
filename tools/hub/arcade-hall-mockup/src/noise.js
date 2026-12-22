/* The hall's sounds, made on the spot (no files). Off until the student turns them on. makeNoise() -> { set(on), on, play(name, { pan, k }) }.
   names: wake, step, press, dive, ready, open, back, ticket, win, kick, bounce, thud, goal, flip, pet. pan: -1 left .. 1 right. k: strength 0..1.
   Every sound is short, round and quiet, and the bells all sit on one scale (D E F# A B), so any two that meet sound right together. */
const SCALE = [0, 2, 4, 7, 9], D3 = 146.832, note = (i) => D3 * Math.pow(2, Math.floor(i / 5) + SCALE[((i % 5) + 5) % 5] / 12), MOST = 8;   // note(0) is D3, five steps to the next D

/* A sound is written with two tools: tone(from Hz, to Hz, start, length, how loud, more) and hiss(from Hz, to Hz, start, length, how loud, more).
   more: type (of wave or filter), in (how long it takes to rise), top (a lid on the brightness), q (how narrow the hiss is), hold (0..1 of the length kept before it dies away), wet (some of it goes to the small echo). */
export const SOUNDS = {
    wake: { len: 0.5, first: 1, make({ tone, hiss }, k) { [5, 7, 9].forEach((n, i) => { tone(note(n) * 0.985, note(n), i * 0.075, 0.2, 0.17 * (0.6 + 0.4 * k), { type: "triangle", top: 2600, wet: 0.3 }); tone(note(n) * 2, note(n) * 2, i * 0.075, 0.09, 0.03, {}); }); tone(110, 165, 0, 0.42, 0.12, { in: 0.12 }); hiss(500, 2400, 0, 0.22, 0.02, { q: 1.2, in: 0.08 }); } },
    step: { len: 0.13, first: 0, make({ tone, hiss }, k, n) { tone(n % 2 ? 168 : 150, 84, 0, 0.08, 0.3 * k, { in: 0.004 }); hiss(n % 2 ? 620 : 520, 260, 0, 0.07, 0.32 * k, { type: "lowpass", in: 0.003 }); } },
    press: { len: 0.2, first: 2, make({ tone, hiss }) { hiss(2600, 1500, 0, 0.028, 0.12, { q: 1.6 }); tone(300, 150, 0.004, 0.09, 0.26, { type: "triangle", top: 1500 }); hiss(1700, 1200, 0.075, 0.022, 0.05, { q: 2 }); tone(note(8), note(8), 0.012, 0.16, 0.08, { wet: 0.4 }); } },
    dive: { len: 3.5, first: 3, long: true, make({ tone, hiss }) {
        for (const [f, g, w] of [[0.5, 0.07, "sine"], [1, 0.1, "sine"], [1.004, 0.085, "triangle"], [1.5, 0.045, "sine"]]) tone(D3 * f, D3 * 2.5 * f, 0, 3.35, g, { type: w, top: 1300, in: 2.3, hold: 0.8, slow: 1 });
        hiss(260, 1500, 0, 3.3, 0.04, { q: 0.8, in: 2.4, hold: 0.82 }); for (let i = 0; i < 9; i++) tone(note(4 + i), note(4 + i), 0.25 + i * 0.31, 0.62, 0.026 + 0.0045 * i, { in: 0.03, wet: 0.6 });
    } },
    ready: { len: 0.95, first: 3, make({ tone }) { [[10, 0], [12, 0.085], [14, 0.17]].forEach(([n, t], i) => { tone(note(n), note(n), t, 0.5 + 0.1 * i, 0.15, { in: 0.006, wet: 0.45 }); tone(note(n) * 2.0, note(n) * 2.0, t, 0.18, 0.03, { in: 0.004 }); }); tone(note(5), note(5), 0, 0.5, 0.1, { type: "triangle", top: 900, in: 0.02 }); } },
    open: { len: 0.4, first: 1, make({ tone }) { tone(note(7), note(7), 0, 0.2, 0.12, { type: "triangle", top: 1800, in: 0.006, wet: 0.3 }); tone(note(10), note(10), 0.07, 0.26, 0.12, { type: "triangle", top: 2200, in: 0.006, wet: 0.3 }); } },
    back: { len: 0.4, first: 1, make({ tone }) { tone(note(10), note(10), 0, 0.18, 0.11, { type: "triangle", top: 1800, in: 0.006, wet: 0.3 }); tone(note(6), note(6), 0.075, 0.26, 0.12, { type: "triangle", top: 1500, in: 0.006, wet: 0.3 }); } },
    // a soft pull of paper and a small bell that climbs the scale as the count goes up (k: 0.3 at the first ticket .. 0.9 at the last)
    ticket: { len: 0.14, first: 1, gap: 0.03, make({ tone, hiss }, k) { const n = Math.round(5 + 12 * Math.min(1, Math.max(0, (k - 0.3) / 0.6))), f = note(n); hiss(1900, 3400, 0, 0.034, 0.075, { q: 1.1, in: 0.006 }); tone(170, 120, 0, 0.03, 0.1, {}); tone(f, f, 0.004, 0.115, 0.16, { type: "triangle", top: 3200, in: 0.004, wet: 0.14 }); } },
    // our own little tune: up a step, over the top and home, with a warm chord under the last note
    win: { len: 1.75, first: 4, make({ tone, hiss }) { [[7, 0, 0.16], [10, 0.12, 0.16], [9, 0.24, 0.16], [12, 0.36, 0.2], [11, 0.5, 0.14], [15, 0.62, 0.8]].forEach(([n, t, l]) => { tone(note(n), note(n), t, l + 0.16, 0.15, { type: "triangle", top: 3000, in: 0.006, wet: 0.35 }); tone(note(n) * 2, note(n) * 2, t, l * 0.6 + 0.05, 0.03, { in: 0.004 }); }); [[0, 0.09], [5, 0.075], [7, 0.06], [12, 0.045]].forEach(([n, g]) => tone(note(n), note(n), 0.62, 0.95, g, { in: 0.02, wet: 0.3 })); tone(note(0), note(0), 0, 0.3, 0.1, { type: "triangle", top: 700 }); hiss(5200, 7400, 0.62, 0.45, 0.014, { q: 0.9, in: 0.03 }); } },
    kick: { len: 0.2, first: 2, make({ tone, hiss }, k) { const g = 0.45 + 0.55 * k; tone(300, 88, 0, 0.15, 0.4 * g, { in: 0.003 }); hiss(1500, 500, 0, 0.032, 0.16 * g, { q: 0.8, in: 0.002 }); } },
    bounce: { len: 0.17, first: 0, gap: 0.045, make({ tone, hiss }, k) { const g = 0.25 + 0.75 * k; tone(250 + 60 * k, 128, 0, 0.12, 0.27 * g, { in: 0.003 }); tone(520, 300, 0, 0.045, 0.05 * g, {}); hiss(900, 500, 0, 0.02, 0.09 * g, { q: 0.8, in: 0.002 }); } },
    thud: { len: 0.34, first: 2, gap: 0.06, make({ tone, hiss }, k) { const g = 0.4 + 0.6 * k; tone(172, 72, 0, 0.24, 0.38 * g, { in: 0.004 }); tone(262, 220, 0, 0.11, 0.15 * g, { type: "triangle", top: 900, in: 0.003 }); hiss(420, 180, 0, 0.09, 0.3 * g, { type: "lowpass", in: 0.003 }); [0.07, 0.115, 0.15].forEach((t, i) => tone(690 - 40 * i, 640 - 40 * i, t, 0.04, 0.03 * g * (1 - 0.25 * i), { type: "triangle", top: 1600 })); } },
    goal: { len: 1.45, first: 4, make({ tone, hiss }) { hiss(420, 1250, 0, 1.0, 0.13, { q: 0.55, in: 0.16, hold: 0.35 }); hiss(1100, 2100, 0.05, 0.8, 0.04, { q: 0.7, in: 0.2, hold: 0.3 }); [[5, 0], [7, 0.09], [10, 0.18], [12, 0.27], [14, 0.4], [12, 0.52], [15, 0.64]].forEach(([n, t], i) => { tone(note(n), note(n), t, i > 5 ? 0.6 : 0.2, 0.14, { type: "triangle", top: 2800, in: 0.006, wet: 0.35 }); }); tone(note(0), note(0), 0.64, 0.6, 0.13, { type: "triangle", top: 800, in: 0.01 }); tone(note(7), note(7), 0.64, 0.6, 0.06, { in: 0.01, wet: 0.3 }); } },
    flip: { len: 0.36, first: 1, make({ tone, hiss }) { [0, 0.042, 0.08, 0.114, 0.144, 0.18].forEach((t, i) => { const g = i === 5 ? 1.5 : 1 - 0.09 * i; hiss(1500 + 130 * i, 900, t, 0.024, 0.11 * g, { q: 1.3, in: 0.002 }); tone(330 + 22 * i, 210, t, 0.03, 0.09 * g, { type: "triangle", top: 1400 }); }); } },
    pet: { len: 0.5, first: 2, make({ tone }) { [[520, 860, 0, 0.12], [640, 1040, 0.15, 0.17]].forEach(([a, b, t, l]) => { tone(a, b, t, l, 0.12, { in: 0.014, hold: 0.45, wet: 0.35, wob: 1 }); tone(a * 2, b * 2, t, l * 0.8, 0.018, { in: 0.014, hold: 0.4 }); }); } },
};

/** Everything goes through one volume, a soft ceiling that catches loud moments, and a small warm echo. Returns { in, wet, fine (some hiss to cut from) }. */
export function chain(ctx, level = 0.5) {
    const all = ctx.createGain(), hold = ctx.createDynamicsCompressor(), lid = ctx.createWaveShaper(), wet = ctx.createGain(), wait = ctx.createDelay(0.5), warm = ctx.createBiquadFilter(), again = ctx.createGain(), L = 2048, c = new Float32Array(L); all.gain.value = level;
    hold.threshold.value = -16; hold.knee.value = 8; hold.ratio.value = 12; hold.attack.value = 0.003; hold.release.value = 0.16; for (let i = 0; i < L; i++) { const v = (i / (L - 1)) * 2 - 1; c[i] = 0.8 * Math.tanh(v / 0.8); } lid.curve = c;
    wait.delayTime.value = 0.125; warm.type = "lowpass"; warm.frequency.value = 1700; again.gain.value = 0.3; wet.connect(wait); wait.connect(warm); warm.connect(all); warm.connect(again); again.connect(wait); all.connect(hold); hold.connect(lid); lid.connect(ctx.destination);
    const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * 1.5), ctx.sampleRate), d = b.getChannelData(0); let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; }
    return { in: all, wet, fine: b };
}
/** How loud a sound is from start to end: up in "in" seconds, held for a while if asked, then a natural fall to nothing. */
function rise(len, loud, m) { const n = Math.min(600, Math.max(48, Math.round(len * 900))), c = new Float32Array(n), a = Math.min(m.in || 0.005, len * 0.8) / len, keep = Math.max(a, m.hold || 0); for (let i = 1; i < n - 1; i++) { const u = i / (n - 1), d = (u - keep) / (1 - keep); c[i] = loud * (u < a ? Math.sin((u / a) * 1.5708) ** 2 : u < keep ? 1 : Math.exp(-5.2 * d) * Math.min(1, (1 - d) * 6)); } return c; }
/** Start one sound at a time t. Returns { end (when it is over), out, stop(at, how long to fade) }. */
export function voice(ctx, bus, name, { pan = 0, k = 1 } = {}, t = ctx.currentTime, turn = 0) {
    const s = SOUNDS[name], out = ctx.createGain(), echo = ctx.createGain(), parts = []; let to = out; k = Math.min(1, Math.max(0, +k || 0)); if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.min(1, Math.max(-1, +pan || 0)); out.connect(p); to = p; } to.connect(bus.in); echo.connect(bus.wet);
    const shape = (src, at, len, loud, m) => { const g = ctx.createGain(); g.gain.value = 0; g.gain.setValueCurveAtTime(rise(len, loud, m), at, len); src.connect(g); g.connect(out); if (m.wet) { const w = ctx.createGain(); w.gain.value = m.wet; g.connect(w); w.connect(echo); } src.start(at); src.stop(at + len + 0.01); parts.push(src); };
    const lid = (src, hz, type = "lowpass", q = 0.6) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; src.connect(f); return f; };
    s.make({
        tone(a, b, at, len, loud, m = {}) { const o = ctx.createOscillator(); o.type = m.type || "sine"; o.frequency.setValueAtTime(a, t + at); if (b !== a) o.frequency.exponentialRampToValueAtTime(b, t + at + len * (m.slow ? 0.95 : 0.8)); if (m.wob) { const w = ctx.createOscillator(), d = ctx.createGain(); w.frequency.value = 23; d.gain.value = 16; w.connect(d); d.connect(o.frequency); w.start(t + at); w.stop(t + at + len); parts.push(w); } const n = m.top ? lid(o, m.top) : o; if (m.slow) { n.frequency.setValueAtTime(220, t + at); n.frequency.exponentialRampToValueAtTime(m.top, t + at + len * 0.9); } wire(o, n, t + at, len, loud, m); },
        hiss(a, b, at, len, loud, m = {}) { const o = ctx.createBufferSource(); o.buffer = bus.fine; o.loop = true; const f = lid(o, a, m.type || "bandpass", m.q || 0.7); f.frequency.setValueAtTime(a, t + at); f.frequency.exponentialRampToValueAtTime(b, t + at + len); wire(o, f, t + at, len, loud, m); },
    }, k, turn);
    function wire(src, last, at, len, loud, m) { shape({ connect: (g) => last.connect(g), start: (q) => src.start(q), stop: (q) => { try { src.stop(q); } catch { /* over already */ } } }, at, len, loud, m); }
    return { end: t + s.len, out, name, first: s.first, stop(at, fade = 0.03) { out.gain.cancelScheduledValues(at); out.gain.setValueAtTime(1, at); out.gain.linearRampToValueAtTime(0, at + fade); echo.gain.setTargetAtTime(0, at, fade / 3); parts.forEach((p) => p.stop(at + fade + 0.01)); this.end = at + fade; }, drop() { try { out.disconnect(); to.disconnect(); echo.disconnect(); } catch { /* gone */ } } };
}

export function makeNoise() {
    let on = false, ctx = null, bus = null, live = [], turn = 0, asked = null; const last = {}, quiet = (p) => { if (p && p.catch) p.catch(() => {}); return p; };
    /** Sound can only start after a tap or a key. If it isn't running yet, the newest sound waits a moment for it; nothing piles up. */
    function go(name, m) {
        const s = SOUNDS[name], t = ctx.currentTime; if (t - (last[name] === undefined ? -9 : last[name]) < (s.gap || 0.02)) return; last[name] = t; live = live.filter((v) => { if (v.end + 0.5 > t) return true; v.drop(); return false; });
        if (name !== "dive") live.forEach((v) => { if (v.name === "dive" && v.end > t + 0.3 && (name === "ready" || name === "back" || name === "open")) v.stop(t, 0.22); });   // skipped ahead: the long rise bows out
        const now = live.filter((v) => v.end > t); if (now.length >= MOST) { const v = now.reduce((a, b) => (b.first < a.first ? b : a)); if (v.first > s.first) return; v.stop(t, 0.012); }
        live.push(voice(ctx, bus, name, m, t + 0.004, turn++));
    }
    return {
        set(v) {
            on = !!v; try {
                if (on && !ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A({ latencyHint: "interactive" }); bus = chain(ctx); ctx.onstatechange = () => { if (ctx && ctx.state === "running" && on && asked) { const [n, m, at] = asked; asked = null; if (performance.now() - at < 700) try { go(n, m); } catch { /* no sound here */ } } }; }
                if (ctx) { if (on) { bus.in.gain.setTargetAtTime(0.5, ctx.currentTime, 0.01); quiet(ctx.resume()); } else { asked = null; const c = ctx; bus.in.gain.setTargetAtTime(0, c.currentTime, 0.02); setTimeout(() => { if (!on && c.state === "running") quiet(c.suspend()); }, 160); } }
            } catch { ctx = bus = null; }
        },
        get on() { return on; },
        play(name, m) { if (!on || !ctx || !SOUNDS[name]) return; try { if (ctx.state !== "running") { asked = [name, m, performance.now()]; quiet(ctx.resume()); return; } go(name, m); } catch { /* no sound here: the hall carries on */ } },
    };
}
