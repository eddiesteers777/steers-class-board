/* ==========================================
   Anchor Board — what kart country sounds like (Dec 26 2026, QUEUE 404): your engine and up to three others, tires on every kind of ground, wind, hits, chimes, the sea, birds, the fair's organ far away, and the music.
   Everything is made in the browser. The hits, tires and instruments are worked out once in js/kartSoundBake.js; the tunes and the band are js/kartMusic.js; this file plays them and keeps them in balance.

     makeKartSound({ ctx, on, music, volume, rnd, store }) -> {      (only on, music and volume matter to the game; the others are for tests)
       unlock()              from a key or a touch (browsers ask for that). Safe to call as often as you like; the first key or touch on the page does it too
       engine(id, o)         every picture, for every kart near enough to hear. o (the same object can be used again and again): { me, body, top (speed as a share of full speed, 0 to 1.3), gas, boost (seconds left), up,
                             kind (the ground: KINDS in js/kartMap.js), drift, slip, tier, charge (as js/kartCore.js counts it), near (0 to 1), pan (-1 left to 1 right) }. At most three besides your own are heard
       quiet(id)             that kart is gone or too far away
       hear(ev, near, pan)   something happened: a kart's own events (js/kartCore.js), a mode's (PLAN.md), or { t: "horn", n }. A chime that is only for the one driving is left out when near is 0.6 or less
       ambience(o)           a few times a second: { place, high, water, wind, fair (each 0 to 1), tunnel }
       music(which)          "roam" | "race" | "final" | "done" | "garage" | "off"
       set({ on, music, volume }), pause(yes), end()
       tick(ms), ready(), info()     for tools/hub/kart/sound.html: do ms of waiting work now; a promise for when everything is made; what is going on
     }
     rev(r, top, gas, up, boost, drift, dt)   the pretend gears, as numbers only, so node can test them: r.rev (how fast the engine turns), r.load (how hard it pulls), r.gear

   Kind to a small Chromebook: nothing is made while driving but the one small player each sound needs (the browser asks for a new one every time); everything else is made once and turned up and down.
   Off means off: no audio at all is opened while the sound is switched off. A tab nobody looks at is silent, and so is a paused game. Whatever overlaps, the last two steps before the speaker hold it under -1 dB.
========================================== */
import { RATE, SFX, SLOW, LOOPS, KIT, surf, dice } from "./kartSoundBake.js?v=1";
import { SONGS, LAP, makeTape, score } from "./kartMusic.js?v=1";
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, u) => a + (b - a) * u, up12 = (n) => 2 ** (n / 12);

/* ---------- the balance: how loud everything is, in one place ---------- */
export const MIX = { engine: 0.09, rival: 0.11, roll: 0.16, slide: 0.28, wind: 0.2, hum: 0.27, turbine: 0.17, sea: 0.1, organ: 0.13, music: 0.14, cues: 1 };
/** Things that happen: [how loud, how important (when there is no room, the least important gives way), 1 if it is a note and so follows the band's key]. */
const CUES = {
    hop: [0.25, 2], land1: [0.24, 2], land2: [0.42, 3], land3: [0.6, 4], wall1: [0.4, 3], wall2: [0.62, 4], bump1: [0.36, 3], bump2: [0.4, 3], splash: [0.42, 3], trick: [0.34, 3, 1], go1: [0.28, 3], go2: [0.36, 4], go3: [0.46, 5], pad: [0.4, 4, 1], tow: [0.34, 3],
    tier1: [0.5, 6, 1], tier2: [0.52, 6, 1], tier3: [0.56, 6, 1], pop: [0.34, 2], putt: [0.15, 0], chirp: [0.13, 1], crate: [0.42, 2], barrel: [0.44, 2], cone: [0.34, 2], tires: [0.4, 2], hay: [0.36, 2], sign: [0.38, 2], flag: [0.3, 1], pumpkin: [0.4, 2], buoy: [0.4, 2], plank: [0.4, 2], pin: [0.34, 2], ball: [0.5, 3],
    strike: [0.52, 5, 1], cheer: [0.4, 5], ding: [0.4, 5, 1], link: [0.22, 3, 1], bank: [0.36, 4, 1], find: [0.42, 5, 1], near: [0.12, 2, 1], begin: [0.32, 4, 1], ibox: [0.46, 6, 1], igot: [0.42, 6, 1], iring: [0.44, 5, 1], ipuff: [0.5, 5], iline: [0.44, 5], isail: [0.5, 5], beep: [0.42, 7, 1], start: [0.5, 7, 1], lap: [0.4, 5, 1], final: [0.5, 7, 1], finish: [0.5, 7, 1], medal: [0.42, 6, 1], up: [0.3, 4, 1], down: [0.24, 4, 1], wrong: [0.32, 5, 1],
    rescue: [0.32, 4, 1], miss: [0.24, 3, 1], horn0: [0.42, 5], horn1: [0.46, 5], horn2: [0.36, 5], gull1: [0.09, 0], gull2: [0.09, 0], gull3: [0.08, 0], bird1: [0.055, 0], bird2: [0.045, 0], bird3: [0.055, 0], bird4: [0.04, 0], bird5: [0.05, 0],
};
/** The engines: how slow and fast they beat (a second), where the body rings, how much every other beat differs (a putt-putt), how bright. */
const VOICE = { launch: { lo: 46, hi: 168, ring: 520, lame: 0.42, sub: 0.34, cut: 1 }, tug: { lo: 34, hi: 122, ring: 350, lame: 0.75, sub: 0.42, cut: 0.86 }, hopper: { lo: 62, hi: 222, ring: 830, lame: 0.25, sub: 0.22, cut: 1.15 }, woody: { lo: 41, hi: 150, ring: 430, lame: 0.6, sub: 0.36, cut: 0.95 } };
const HORNS = { launch: "horn0", tug: "horn1", hopper: "horn2", woody: "horn0" };
/** Rolling and sliding on each kind of ground: [which loop, how loud]. */
const ROLL = { asphalt: ["asphalt", 0.75], dirt: ["dirt", 0.8], wood: ["wood", 1.05], stone: ["stone", 0.95], curb: ["curb", 1.2], grass: ["grass", 0.6], sand: ["sand", 0.65], rock: ["rock", 1.1], shallow: ["water", 0.9], deep: ["water", 0.5] };
const SLIDE = { asphalt: ["squeal", 0.62], curb: ["squeal", 0.62], stone: ["squeal", 0.5], dirt: ["gravel", 0.85], rock: ["gravel", 0.9], wood: ["creak", 0.85], grass: ["swish", 0.6], sand: ["spray", 0.7], shallow: ["spray", 0.8], deep: ["spray", 0.3] };
const KNOCKS = { crate: "crate", barrel: "barrel", cone: "cone", tires: "tires", hay: "hay", sign: "sign", flag: "flag", pumpkin: "pumpkin", buoy: "buoy", plank: "plank", pin: "pin", ball: "ball" };
export const LISTS = { CUES, VOICE, HORNS, ROLL, SLIDE, KNOCKS };   // for the test: every ground, kart and loose thing in the game has a sound
const SONG = { roam: ["roam", 1, 0], race: ["race", 1, 0], final: ["race", 1.1, 2], done: ["win", 1, 0], garage: ["garage", 1, 0] };
/** Notes that sound right whatever comes next to them: gates and links climb these. */
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], TIERS = [0, 0.75, 1.7, 2.9];

/* ---------- the pretend gears ---------- */
const TOPS = [0.36, 0.69, 1.05];
export const newRevs = () => ({ gear: 0, rev: 0.14, load: 0, cut: 0, calm: 0 });
export function rev(r, top, gas, up, boost, drift, dt) {
    if (r.cut > 0) r.cut -= dt; if (r.gear < 2 && top > TOPS[r.gear]) { r.gear++; r.cut = 0.11; } else if (r.gear > 0 && top < TOPS[r.gear - 1] * 0.86) { r.gear--; r.cut = 0.05; }
    let w = 0.14 + 0.86 * (top / TOPS[r.gear]); if (top < 0.05 && gas > 0) w = Math.max(w, 0.14 + 0.42 * gas); if (w > 1) w = 1 + (w - 1) * 0.55; if (!up) w += 0.17; else if (drift) w += 0.045;   // in the air the wheels spin free
    r.calm = Math.abs(w - r.rev) < 0.03 && boost <= 0 && !drift ? r.calm + dt : Math.max(0, r.calm - dt * 6); r.rev += (w - r.rev) * (1 - Math.exp(-dt * (r.cut > 0 ? 24 : up ? 14 : 7)));
    const l = r.cut > 0 ? 0.1 : boost > 0 ? 1 : gas * (up ? 1 : 0.65); r.load += (l - r.load) * (1 - Math.exp(-dt * (l > r.load ? 16 : 9))); return r;
}

export function makeKartSound(o = {}) {
    const rnd = o.rnd || Math.random, own = !o.ctx, offline = !own && typeof o.ctx.startRendering === "function", web = typeof window !== "undefined" ? window : null, page = typeof document !== "undefined" ? document : null, clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
    let ac = o.ctx || null, rig = null, on = o.on !== false, tunes = o.music !== false, vol = o.volume == null ? 1 : o.volume, paused = false, dead = false, timer = 0, sleep = 0, now = 0, body = "launch", spent = 0;

    /* ---------- making the sounds, a little at a time ---------- */
    const store = o.store || { made: {}, kit: null, done: false }, made = store.made; let kit = store.kit, work = null, done = store.done, told = [], tape = null;
    const keep = (name, lists, rate = RATE) => { if (typeof AudioBuffer !== "function") return; const b = new AudioBuffer({ length: lists[0].length, numberOfChannels: lists.length, sampleRate: rate }); lists.forEach((l, c) => b.copyToChannel(l, c)); made[name] = b; };
    function* bakery() {
        let n = 11; const r = () => dice((n += 97)), first = ["air", "asphalt", "hop", "hum", "tier1", "tier2", "tier3", "go1", "go2", "go3", "land1", "land2", "wall1", "bump1", "squeal", "dirt", "gravel", "rival", "turbine", "pop", "pad", "grass", "curb"];
        for (const k of [...first, ...Object.keys(LOOPS), ...Object.keys(SFX)]) if (!made[k]) { keep(k, [(LOOPS[k] || SFX[k])(r())]); yield; }
        kit = store.kit = yield* KIT(r()); yield; tape = makeTape(kit); for (const id of ["roam", "race", "garage", "win"]) for (const p of [0, 1]) { tape.learn(id, p); yield; } for (const k of Object.keys(SLOW)) { keep(k, [yield* SLOW[k](r())]); yield; } keep("surf", yield* surf(r()), RATE / 2);
        // the fair's organ: its waltz once round, with the end already ringing into the start; one ear, half the numbers, because it is only ever far away
        const T = makeTape(kit, RATE / 2), s = SONGS.fair, bars = score(s).bars, l = new Float32Array(T.longest()), q = new Float32Array(T.longest()); T.load("fair"); T.mix(); const f = T.cut(l, q), x = new Float32Array(f * bars); for (let b = 0; b < bars; b++) { T.mix(); T.cut(l, q); for (let i = 0; i < f + LAP; i++) x[(b * f + i) % x.length] += (l[i] + q[i]) * 0.7; yield; } keep("organ", [x], RATE / 2);
    }
    function bake(until) { if (done || dead || !on) return; work = work || bakery(); do if (work.next().done) { done = store.done = true; told.forEach((f) => f()); told = []; return; } while (clock() < until); }

    /* ---------- the desk ---------- */
    const knob = (p, v, block) => { p.value = v; if (block) try { p.automationRate = "k-rate"; } catch { /* an older browser: a little more work for it, the same sound */ } return { p, v }; };
    /** Turns something, smoothly, and only when it is worth it. */
    const turn = (k, v, t = 0.03) => { if (Math.abs(v - k.v) <= Math.abs(k.v) * 0.003 + 1e-5) return; k.v = v; k.p.setTargetAtTime(v, now, t); };
    function build() {
        const g = (v, to) => { const n = ac.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }, sieve = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; }, side = (to) => { if (!ac.createStereoPanner) { const n = g(1, to); n.pan = null; return n; } const n = ac.createStereoPanner(); n.connect(to); return n; };
        const bend = (fn) => { const n = ac.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = fn(i / 512 - 1); n.curve = c; return n; }, spin = (name, at = 0) => { const s = ac.createBufferSource(); s.buffer = made[name]; s.loop = true; s.start(0, at); return s; };
        // the way out: no rumble, a limiter, a ceiling that nothing passes (straight up to 0.6, never over 0.89), the volume
        const out = g(0, ac.destination), top = bend((x) => { const v = Math.abs(x * 2); return Math.sign(x) * (v < 0.6 ? v : 0.6 + 0.29 * Math.tanh((v - 0.6) / 0.29)); }), half = g(0.5 * 0.6, top), lim = ac.createDynamicsCompressor(), sum = sieve("highpass", 32, 0.6, lim); top.connect(out); lim.threshold.value = -9; lim.knee.value = 5; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.16; lim.connect(half);
        const drive = g(1, sum), fx = g(MIX.cues, sum), air = g(1, sum), band = g(1), reel = g(0, band), under = g(MIX.music, sum); band.connect(under);
        // the tunnel: two echoes that answer each other, joined in only while you are in there
        const send = g(0.5), d1 = ac.createDelay(0.4), d2 = ac.createDelay(0.4), dull = sieve("lowpass", 1700, 0.5), back = g(0.46), wet = g(0), pl = side(wet), pr = side(wet); d1.delayTime.value = 0.083; d2.delayTime.value = 0.127; if (pl.pan) { pl.pan.value = -0.7; pr.pan.value = 0.7; } send.connect(d1); d1.connect(dull); dull.connect(d2); d2.connect(back); back.connect(d1); d1.connect(pl); d2.connect(pr);
        const R = (rig = { out: knob(out.gain, 0), sum, drive, fx, air, band: knob(band.gain, 1), reel: knob(reel.gain, 0), reelIn: reel, lim, send, echo: wet, wet: knob(wet.gain, 0), wired: false, wire: 0, src: null });
        // your engine: a saw with every other tooth shorter, a square a hair out of tune, a sine under them, and breath that comes in puffs; pushed a little, then rounded off
        const mixer = g(0.7), push = bend((x) => Math.tanh(x * 1.9) * 0.8), low = sieve("lowpass", 500, 0.6), ringer = sieve("peaking", 520, 1.1), lev = g(0, drive); ringer.gain.value = 6.5; mixer.connect(push); push.connect(low); low.connect(ringer); ringer.connect(lev);
        const osc = (type, v) => { const n = ac.createOscillator(), a = g(v, mixer); if (type) n.type = type; n.connect(a); return { n, f: knob(n.frequency, 60, true), a }; }; const saw = osc("", 0.62), sq = osc("square", 0.1), sub = osc("sine", 0.3), breath = g(0.05, mixer), puffs = g(0.12, null), throat = sieve("bandpass", 700, 0.8, breath); saw.n.connect(puffs); puffs.connect(breath.gain);
        R.eng = { saw, sq, sub, low: knob(low.frequency, 500, true), ring: knob(ringer.frequency, 520, true), lev: knob(lev.gain, 0), puffs: knob(puffs.gain, 0.12), breath: knob(breath.gain, 0.05), throat, tf: knob(throat.frequency, 700, true), r: newRevs(), last: -9, boost: 0, load: 0, putt: 0, body: "" }; saw.n.start(); sq.n.start(); sub.n.start();
        // the wind
        const wf = sieve("bandpass", 420, 0.55), wg = g(0, drive); wf.connect(wg); R.wind = { in: wf, f: knob(wf.frequency, 420, true), g: knob(wg.gain, 0) };
        /** Something that goes on and on: two decks, so one ground can fade into the next; a deck with nothing to play costs nothing. */
        const looper = (to, pan) => { const all = g(0), dull = pan ? sieve("lowpass", 3000, 0.4) : null, p = pan ? side(to) : null; if (pan) { all.connect(dull); dull.connect(p); p.disconnect(); } return { to, way: p || all, joined: false, off: 0, name: "", at: 0, k: 0, idle: 0, g: knob(all.gain, 0), dull: dull && knob(dull.frequency, 3000, true), pan: p && p.pan ? knob(p.pan, 0) : null, decks: [0, 1].map(() => ({ g: g(0, all), src: null, rate: null })) }; };
        R.roll = looper(drive); R.slide = looper(drive); R.hum = looper(drive); R.turbine = looper(drive); R.sea = looper(air); R.organ = looper(air, true); R.loops = [R.roll, R.slide, R.hum, R.turbine, R.sea, R.organ]; R.rivals = [0, 1, 2].map(() => ({ id: null, seen: 0, near: 0, d: 1, rush: 0, hold: 0, r: newRevs(), loop: looper(drive, true) }));
        R.voices = Array.from({ length: 14 }, () => { const p = side(fx), a = g(1, p); p.disconnect(); return { a, p, src: null, end: 0, pri: 0, joined: false }; }); R.reels = [0, 1, 2].map(() => ({ buf: null, end: 0, src: null })); R.spin = spin;
        turn(R.out, vol, 0.05);
    }
    /** The plain noise that the wind and the engine's breath are cut from starts as soon as it has been made. */
    const breeze = () => { if (!rig.src && made.air) { rig.src = rig.spin("air", 0.4); rig.src.connect(rig.wind.in); rig.src.connect(rig.eng.throat); } };
    function play(L, name, fade = 0.12) {
        if (L.name === name) return; const t = now, old = L.decks[L.k]; if (name && !made[name]) return; if (name && L.name && t - L.at < 0.08) return; L.at = t; L.name = name;
        if (old.src) { old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, fade / 4); old.src.stop(t + fade * 1.6 + 0.03); old.src = null; old.end = t + fade * 1.6 + 0.03; } if (!name) return; if (!L.joined) { L.way.connect(L.to); L.joined = true; }
        L.k ^= 1; const d = L.decks[L.k], s = ac.createBufferSource(), from = d.end > t ? t + 0.03 : t; d.g.gain.cancelScheduledValues(t); d.g.gain.setTargetAtTime(0, t, 0.006); d.g.gain.setTargetAtTime(1, from + 0.002, fade / 3); s.buffer = made[name]; s.loop = true; s.connect(d.g); s.start(from, rnd() * s.buffer.duration * 0.9); d.src = s; d.rate = knob(s.playbackRate, 1); d.end = 1e9;
    }
    const pitch = (L, v, t) => { const d = L.decks[L.k]; if (d.src) turn(d.rate, v, t); };
    /** Turned right down for half a second: take the record off. */
    const rest = (L) => { if (L.g.v > 1e-4) L.idle = 0; else if (L.name) { if (!L.idle) L.idle = now; else if (now - L.idle > 0.5) { play(L, ""); L.idle = 0; L.off = now + 0.4; } } else if (L.joined && now > L.off) { L.way.disconnect(L.to); L.joined = false; } };

    /* ---------- things that happen ---------- */
    let key = 0; const last = {};
    /** gain and rate on top of the list's own; pan; wait: seconds from now. */
    function say(name, gain = 1, rate = 1, pan = 0, wait = 0) {
        const c = CUES[name], b = made[name]; if (!c || !b) return; const t = now + 0.003 + wait, since = t - (last[name] == null ? -9 : last[name]); if (since < 0.04 && since > -0.04) return; if (since < 0.18 && since > 0 && c[1] < 4) gain *= 0.7; last[name] = t;
        let v = null; for (const q of rig.voices) if (q.end <= now) { v = q; break; } let at = t; if (!v) { for (const q of rig.voices) if (q.pri <= c[1] && (!v || q.pri < v.pri || (q.pri === v.pri && q.end < v.end))) v = q; if (!v) return; }
        const a = v.a.gain; a.cancelScheduledValues(now); if (v.end > now) { a.setTargetAtTime(0, now, 0.004); at = Math.max(t, now + 0.025); v.src.stop(at); } const s = ac.createBufferSource(), r = rate * (c[2] ? up12(key) : 0.95 + 0.1 * rnd()); s.buffer = b; s.playbackRate.value = r; s.connect(v.a); a.setValueAtTime(c[0] * gain, at); if (v.p.pan) v.p.pan.setValueAtTime(clamp(pan, -1, 1), at); s.start(at); if (!v.joined) { v.p.connect(rig.fx); v.joined = true; } v.src = s; v.end = at + b.duration / r + 0.01; v.pri = c[1];
    }
    /** The band steps back for a moment, so something important is heard. */
    const dip = (deep, secs) => { const p = rig.band.p; p.cancelScheduledValues(now); p.setTargetAtTime(deep, now, 0.025); p.setTargetAtTime(1, now + secs, 0.22); };
    const live = () => rig && !dead && (offline || (ac.state === "running" && !paused)) && ((now = ac.currentTime), true);

    /* ---------- engines ---------- */
    function wave(id) { const V = VOICE[id] || VOICE.launch, n = 34, a = new Float32Array(n), b = new Float32Array(n); for (let h = 1; h < n; h++) b[h] = h % 2 ? (V.lame * 0.8) / h ** 0.95 : 2 / h ** 1.12; rig.eng.saw.n.setPeriodicWave(ac.createPeriodicWave(a, b)); return V; }
    function mine(q) {
        const E = rig.eng, dt = clamp(now - E.last, 0, 0.1), top = clamp(q.top != null ? Math.abs(q.top) : Math.abs(q.v || 0) / 27, 0, 1.35), gas = q.gas || 0, boost = q.boost || 0, first = E.last < 0 || now - E.last > 0.5; if (now === E.last) return; E.last = now; breeze(); body = q.body || body; if (E.body !== body) { E.V = wave(body); E.body = body; turn(E.ring, E.V.ring); E.sub.a.gain.setTargetAtTime(E.V.sub, now, 0.05); }
        const V = E.V, r = rev(E.r, top, gas, q.up !== false, boost, !!q.drift, dt), lull = 1 - 0.4 * clamp((r.calm - 1.5) / 5, 0, 1), f = (V.lo + (V.hi - V.lo) * r.rev) * (1 + 0.005 * Math.sin(now * 5.1) + 0.004 * Math.sin(now * 12.7 + 1)), bright = r.rev * (0.4 + 0.6 * r.load);
        turn(E.saw.f, f / 2, 0.02); turn(E.sq.f, f * 1.006, 0.02); turn(E.sub.f, f, 0.02); turn(E.low, (430 + 1750 * bright + (boost > 0 ? 350 : 0)) * V.cut * (0.6 + 0.4 * lull), 0.04); turn(E.tf, clamp(f * 5, 320, 1500), 0.05); turn(E.puffs, 0.05 + 0.2 * r.load, 0.05); turn(E.breath, 0.02 + 0.07 * r.load, 0.05); turn(E.lev, MIX.engine * (0.42 + 0.58 * r.load) * (0.66 + 0.34 * r.rev) * lull * (r.cut > 0 ? 0.7 : 1), first ? 0.15 : 0.035);
        // let go of the gas at speed: a few soft putts from the pipe
        if (E.load > 0.4 && r.load <= 0.4 && r.rev > 0.4 && r.cut <= 0) E.putt = now + 0.06; E.load = r.load; if (E.putt && now > E.putt) { if (r.load < 0.4 && r.rev > 0.36) { say("putt", 0.6 + 0.6 * rnd()); E.putt = rnd() < 0.7 ? now + 0.09 + 0.16 * rnd() : 0; } else E.putt = 0; }
        // a boost: a small turbine, and a pop from the pipe when it is over
        const T = rig.turbine; if (boost > 0) { play(T, "turbine", 0.1); turn(T.g, MIX.turbine * clamp(boost * 2.5, 0.35, 1), 0.05); pitch(T, 0.85 + 0.42 * clamp(top - 0.8, 0, 0.5) * 2 + 0.05 * boost, 0.12); } else { if (E.boost > 0) say("pop"); turn(T.g, 0, 0.07); rest(T); } E.boost = boost;
        // tires
        const ground = q.up !== false, K = q.kind || "asphalt", ro = ROLL[K] || ROLL.grass, sl = SLIDE[K] || SLIDE.grass, slip = Math.min(1, Math.abs(q.slip || 0) / 0.55), slide = ground && top > 0.2 ? (q.drift ? 0.45 + 0.55 * slip : clamp((slip - 0.35) * 1.4, 0, 1)) * clamp((top - 0.2) * 3, 0, 1) : 0;
        if (top > 0.02 && ground) play(rig.roll, ro[0]); turn(rig.roll.g, ground ? MIX.roll * ro[1] * top ** 1.25 : 0, ground ? 0.04 : 0.02); pitch(rig.roll, 0.5 + 0.62 * top, 0.06); rest(rig.roll); if (slide > 0.02) play(rig.slide, sl[0]); turn(rig.slide.g, MIX.slide * sl[1] * slide, slide > 0 ? 0.05 : 0.06); pitch(rig.slide, 0.84 + 0.16 * top + 0.12 * slip, 0.08); rest(rig.slide);
        // the drift's charge: one held note that climbs, with a jump at each step, and throbs faster as it goes
        const H = rig.hum, n = q.tier || 0, c = q.charge || 0; if (q.drift && c > 0.12) { play(H, "hum", 0.1); const u = n < 3 ? clamp((c - TIERS[n]) / (TIERS[n + 1] - TIERS[n]), 0, 1) : 0; turn(H.g, MIX.hum * (0.55 + 0.15 * n) * clamp((c - 0.12) * 4, 0, 1), 0.04); pitch(H, up12(key + [0, 7, 12, 19][n] + 3.5 * u), 0.02); } else { turn(H.g, 0, 0.035); rest(H); }
        turn(rig.wind.g, MIX.wind * (0.75 * top * top * (1 - 0.6 * (q.towed || 0)) + 0.8 * place.blow + (ground ? 0 : 0.18 * top)), 0.08); turn(rig.wind.f, 330 + 620 * top + 260 * place.blow, 0.1); if (want === "garage" && before) api.music(before);
    }
    function theirs(id, q) {
        let v = null; for (const x of rig.rivals) if (x.id === id) v = x; if (!v) { for (const x of rig.rivals) if (x.id == null) v = v || x; if (!v) { for (const x of rig.rivals) if (!v || x.near < v.near) v = x; if (v.near > (q.near || 0) - 0.08) return; v.hold = now + 0.12; } v.id = id; v.rush = 0; v.d = -1; v.seen = now; v.r.rev = 0.5; }
        const dt = clamp(now - v.seen, 0, 0.1), near = clamp(q.near || 0, 0, 1), top = clamp(q.top != null ? Math.abs(q.top) : Math.abs(q.v || 0) / 27, 0, 1.35), V = VOICE[q.body] || VOICE.launch, r = rev(v.r, top, q.gas == null ? 1 : q.gas, q.up !== false, q.boost || 0, !!q.drift, dt); v.seen = now; v.near = near;
        // coming or going: the pitch leans a little (near is how js/kartView.js hears distance: 46 meters away is nothing)
        const d = 46 * (1 - near ** 0.625); if (v.d >= 0 && dt > 0) v.rush += (clamp((v.d - d) / dt, -30, 30) - v.rush) * (1 - Math.exp(-dt * 6)); v.d = d; const L = v.loop; if (now < v.hold) { turn(L.g, 0, 0.02); return; }
        play(L, "rival", 0.15); turn(L.g, MIX.rival * near * (0.5 + 0.5 * r.load), 0.05); pitch(L, ((V.lo + (V.hi - V.lo) * r.rev) / 100) * (1 + (v.rush / 343) * 1.5), 0.04); turn(L.dull, 420 + 2100 * near * near, 0.06); if (L.pan) turn(L.pan, clamp(q.pan || 0, -0.85, 0.85), 0.06);
    }
    const drop = (v) => { if (v.id == null) return; v.id = null; v.near = 0; turn(v.loop.g, 0, 0.06); };
    /** Nobody has said how your kart is doing for a moment (the garage, a photograph, the end): its sounds fade away. */
    function still() { const E = rig.eng; for (const v of rig.voices) if (v.joined && now > v.end + 0.2) { v.p.disconnect(rig.fx); v.joined = false; v.src = null; } if (E.last > 0 && now - E.last > 0.4) { turn(E.lev, 0, 0.12); turn(rig.wind.g, 0, 0.15); for (const L of [rig.roll, rig.slide, rig.hum, rig.turbine]) { turn(L.g, 0, 0.1); rest(L); } E.boost = 0; E.putt = 0; } for (const v of rig.rivals) { if (v.id != null && now - v.seen > 0.35) drop(v); if (v.id == null) rest(v.loop); } }

    /* ---------- where you are ---------- */
    const place = { blow: 0, water: 0, tunnel: 0, fair: 0, gull: 0, bird: 0 };
    function around(q) {
        breeze(); const t = q.tunnel ? 1 : 0, out = 1 - 0.88 * t, water = clamp(q.water || 0, 0, 1), high = clamp(q.high || 0, 0, 1), fair = clamp(q.fair || 0, 0, 1), W = water * water; place.blow = high * out * (0.7 + 0.3 * Math.sin(now * 0.7) * Math.sin(now * 0.23 + 1)); place.water = water;
        if (W > 0.01) play(rig.sea, "surf", 0.6); turn(rig.sea.g, MIX.sea * W * out * (0.85 + 0.15 * Math.sin(now * 0.17)), 0.35); rest(rig.sea); const far = made.organ ? fair ** 1.4 * out : 0; if (far > 0.02) play(rig.organ, "organ", 0.8); turn(rig.organ.g, MIX.organ * far, 0.4); if (rig.organ.dull) turn(rig.organ.dull, 650 + 1900 * fair, 0.4); rest(rig.organ);
        if (t && !rig.wired) { rig.drive.connect(rig.send); rig.fx.connect(rig.send); rig.echo.connect(rig.sum); rig.wired = true; } if (rig.wired) { turn(rig.wet, t ? 0.55 : 0, 0.12); if (t) rig.wire = now; else if (now - rig.wire > 2) { rig.drive.disconnect(rig.send); rig.fx.disconnect(rig.send); rig.echo.disconnect(rig.sum); rig.wired = false; } }
        if (!place.gull) { place.gull = now + 2 + 4 * rnd(); place.bird = now + 1 + 2 * rnd(); } if (now > place.gull) { place.gull = now + 6 + 11 * rnd(); if (water > 0.3 && !t) say("gull" + (1 + Math.floor(rnd() * 3)), 0.5 + 0.5 * water, 0.92 + 0.16 * rnd(), rnd() * 1.6 - 0.8); }
        if (now > place.bird) { const wood = q.place === "woods" || q.place === "kettle"; place.bird = now + (wood ? 1.6 : 5) + (wood ? 3 : 9) * rnd(); if (!t && high < 0.7 && water < 0.75) say("bird" + (1 + Math.floor(rnd() * 5)), wood ? 1 : 0.5, 0.9 + 0.2 * rnd(), rnd() * 1.6 - 0.8); }
    }

    /* ---------- the band ---------- */
    let want = "off", before = "", song = null, next = 0, lift = 0, sl = null, sr = null, bars = 0;
    function strike(fade = 0.3) { if (!rig) return; song = null; turn(rig.reel, 0, fade / 4); for (const r of rig.reels) if (r.src && r.end > now) { try { r.src.stop(now + fade * 1.4); } catch { /* over already */ } r.end = Math.min(r.end, now + fade * 1.4 + 0.05); } }
    function begin() { const [id, fast, up] = SONG[want]; tape = tape || makeTape(kit); if (!sl) { sl = new Float32Array(tape.longest()); sr = new Float32Array(tape.longest()); } if (want === "race" || want === "roam" || want === "garage") lift = 0; else if (up) lift = up; tape.load(id, { fast, up: lift }); song = id; key = SONGS[id].key + lift - 2; if (key > 6) key -= 12; next = now + (want === "final" ? 1.3 : want === "done" ? 0.45 : 0.6); fresh = true; }
    let fresh = false;
    /** Keeps one bar ahead. */
    function spinOn(n) {
        if (!live() || !tunes || want === "off" || !kit) return; if (!song) { if (now < quietTill) return; begin(); } if (tape.over) { if (now > next - 0.7) { lift = 0; tape.load(tape.then); song = tape.where().song; next += 0.2; key = SONGS[song].key - 2; } return; }
        if (!tape.mix(n) || next - now > 0.95) return; let r = null; for (const q of rig.reels) if (q.end < now) r = r || q; if (!r) return; if (next < now + 0.03) next = now + 0.06; if (fresh) { fresh = false; rig.reel.v = 1; rig.reel.p.setTargetAtTime(1, Math.max(now, next - 0.12), 0.02); }
        r.buf = r.buf || ac.createBuffer(2, sl.length, RATE); const len = tape.cut(sl, sr); r.buf.copyToChannel(sl, 0); r.buf.copyToChannel(sr, 1); const s = ac.createBufferSource(); s.buffer = r.buf; s.connect(rig.reelIn); s.start(next - LAP / RATE, 0, (len + LAP) / RATE); r.src = s; next += len / RATE; r.end = next + 0.05; bars++;
    }
    let quietTill = 0;

    /* ---------- the clock behind it all ---------- */
    function tick(ms = 5) { if (dead) return; const t0 = clock(); bake(t0 + ms); if (live()) { breeze(); still(); spinOn(next - now < 0.5 ? 16 : 5); } spent = Math.max(spent * 0.98, clock() - t0); }
    const wake = () => { if (!timer && !dead && on && !offline) timer = setInterval(tick, 30); };
    const hidden = () => page && page.hidden, hush = () => { if (!rig || !own) return; clearTimeout(sleep); now = ac.currentTime; if (paused || !on || hidden()) { rig.out.v = -1; turn(rig.out, 0, 0.018); sleep = setTimeout(() => { if (ac && ac.state === "running") ac.suspend().catch(() => {}); }, 120); } else { const go = () => { if (!rig || dead) return; now = ac.currentTime; rig.out.v = -1; turn(rig.out, vol, 0.04); }; if (ac.state !== "running") ac.resume().then(go, () => {}); else go(); } };
    const poke = () => api.unlock(), deaf = () => { if (web) { web.removeEventListener("keydown", poke, true); web.removeEventListener("pointerdown", poke, true); } };
    if (own && web && web.addEventListener) { web.addEventListener("keydown", poke, true); web.addEventListener("pointerdown", poke, true); } if (own && page && page.addEventListener) page.addEventListener("visibilitychange", hush);

    const api = {
        unlock() {
            if (dead || !on || (rig && ac.state === "running")) return; try { if (!ac) { const C = web && (web.AudioContext || web.webkitAudioContext); if (!C) { deaf(); return; } try { ac = new C({ latencyHint: "interactive", sampleRate: RATE }); } catch { ac = new C(); } } /* at the lists' own rate: a third less work than at the speaker's */ if (!rig) build(); wake(); if (own && !paused && !hidden()) { now = ac.currentTime; if (ac.state !== "running") hush(); } } catch { rig = null; if (own) ac = null; }
        },
        engine(id, q) { if (!live()) return; if (q.me || id === "me") mine(q); else if (made.rival) theirs(id, q); },
        quiet(id) { if (!live()) return; for (const v of rig.rivals) if (v.id === id) drop(v); },
        hear(e, near = 1, pan = 0) {
            if (!live()) return; if (!(near >= 0)) near = 1; if (!(Math.abs(pan) <= 1)) pan = 0; const me = near > 0.6, k = clamp(near, 0, 1), hard = e.hard || 0;
            switch (e.t) {
                case "hop": if (me) say("hop"); break; case "drift": if (me && rig.roll.name === "asphalt") say("chirp"); break; case "trick": if (me) say("trick"); break;
                case "tier": if (me) { say("tier" + clamp(e.n || 1, 1, 3)); dip(e.n === 3 ? 0.5 : 0.65, 0.22); } break;
                case "boost": if (e.why === "item") break; say(e.why === "pad" ? "pad" : e.why === "tow" ? "tow" : e.why === "drift" ? "go" + clamp(e.n || 1, 1, 3) : e.why === "trick" ? "go1" : "go2", me ? 1 : k * 0.6, 1, pan); break;
                case "land": say(hard < 6 ? "land1" : hard < 12 ? "land2" : "land3", k * (0.35 + 0.65 * Math.min(1, hard / 15)), 1, pan); break; case "wall": say(hard < 7 ? "wall1" : "wall2", k * (0.25 + 0.75 * Math.min(1, hard / 14)), 1, pan); break;
                case "bump": say(rnd() < 0.5 ? "bump1" : "bump2", k * (0.35 + 0.65 * Math.min(1, hard / 9)), 1, pan); break; case "splash": say("splash", k * (0.35 + 0.65 * Math.min(1, hard / 20)), 1, pan); break; case "rescue": if (me) say("rescue"); break; case "spin": if (me) say("miss"); break;
                case "knock": say(KNOCKS[e.kind] || "crate", k * (0.35 + 0.65 * Math.min(1, hard / 13)), 1, pan); break;
                case "count": if (e.n > 0) say("beep"); else { say("start"); dip(0.6, 0.4); } break; case "lap": say("lap"); break; case "final": say("final", 1, song === "race" && !lift ? up12(2) : 1); break;
                case "finish": say("finish"); if (e.result && e.result.medal) say("medal", 1, 1, 0, 2.2); break; case "place": if (e.now < e.was) say("up"); else say("down"); break; case "wrong": if (e.on !== false) { say("wrong"); dip(0.5, 0.5); } break;
                case "box": say("ibox"); dip(0.5, 0.6); break; case "got": if (e.me) say("igot"); else say("ibox", 0.35 * k, 1.1, pan); break; case "use": say("i" + (e.item || "ring"), e.me ? 1 : 0.55 * k, 1, pan); break; case "spent": if (e.me) say("down", 0.7); break;
                case "near": say("near"); break; case "begin": say("begin"); break; case "place-in": say("begin", 0.7); break; case "quit": say("down"); break; case "miss": say("miss"); break;
                case "gate": say("ding", 1, up12(STEPS[clamp((e.n || 1) - 1, 0, 10)])); if (e.of && e.n >= e.of) say("bank", 0.9, 1, 0, 0.12); break; case "link": say("link", 1, up12(STEPS[clamp(Math.round(e.x || 1) - 1, 0, 8)])); break; case "bank": say(e.crash ? "down" : "bank"); break; case "stamp": say("medal", 0.85); dip(0.5, 1); break; case "wave": say("horn0", 0.4 * k, 1.12, pan); break;
                case "jump": for (let i = 0; i < clamp(e.stars || 0, 0, 3); i++) sayAgain("ding", 0.7, up12([0, 7, 12][i]), i * 0.13); if (e.record) say("find", 0.8, 1, 0, 0.45); break;
                case "end": { const m = e.result && e.result.medal; if (m) { say("medal"); dip(0.45, 1.4); if (m === "gold") say("cheer", 0.7, 1, 0, 0.35); } else say(e.result && e.result.record ? "find" : "bank"); break; }
                case "find": say("find"); dip(0.45, 0.9); break; case "strike": { const n = e.n == null ? 10 : e.n; if (n >= 10) { say("strike"); say("cheer", 0.6, 1, 0, 0.4); dip(0.6, 0.8); } else if (n > 0) say("bank", 0.5 + 0.05 * n); else say("miss"); break; } case "goal": say("cheer"); say("bank", 1, 1, 0, 0.05); break;
                case "horn": say(e.n != null ? "horn" + clamp(e.n | 0, 0, 2) : HORNS[body] || "horn0", k, 1, pan); break; default:
            }
        },
        ambience(q) { if (live()) around(q); },
        music(which) { const w = SONG[which] ? which : "off"; if (w === want) return; if (w === "garage") before = want === "done" || want === "off" ? "" : want; else before = ""; want = w; if (rig) { now = ac.currentTime; const f = w === "final" || w === "done" ? 0.2 : 0.35; if (song) strike(f); else song = null; quietTill = now + f * 1.4 + 0.02; } if (w === "off") key = 0; },
        set(v = {}) { if (v.volume != null) { vol = clamp(v.volume, 0, 1); if (live() && !paused) turn(rig.out, vol, 0.05); } if (v.music != null && !!v.music !== tunes) { tunes = !!v.music; if (rig) { now = ac.currentTime; if (!tunes) { strike(0.3); quietTill = now + 0.45; } } } if (v.on != null && !!v.on !== on) { on = !!v.on; if (on) { api.unlock(); wake(); } else { clearInterval(timer); timer = 0; } hush(); } },
        pause(yes) { if (paused === !!yes) return; paused = !!yes; if (own) hush(); else if (rig) { now = ac.currentTime; rig.out.v = -1; turn(rig.out, paused ? 0 : vol, 0.02); } },
        end() { if (dead) return; if (rig) { now = ac.currentTime; rig.out.v = -1; turn(rig.out, 0, 0.012); } dead = true; clearInterval(timer); clearTimeout(sleep); deaf(); if (page && page.removeEventListener) page.removeEventListener("visibilitychange", hush); const a = ac, R = rig; work = kit = tape = null; ac = own ? null : ac; rig = null; const shut = () => { if (R) for (const n of [R.src, R.eng.saw.n, R.eng.sq.n, R.eng.sub.n, ...R.loops.flatMap((l) => l.decks.map((d) => d.src)), ...R.rivals.flatMap((v) => v.loop.decks.map((d) => d.src)), ...R.voices.map((v) => v.src), ...R.reels.map((r) => r.src)]) try { if (n) { n.stop(); n.disconnect(); } } catch { /* never started */ } if (own && a) a.close().catch(() => {}); if (!o.store) for (const k of Object.keys(made)) delete made[k]; }; if (offline) return; setTimeout(shut, own && a && a.state === "running" ? 90 : 0); },
        tick, ready: () => new Promise((go) => { if (done || !on || dead) go(); else { told.push(go); wake(); } }), info: () => ({ state: ac ? ac.state : "none", made: Object.keys(made).length, done, song, want, key, bars, tick: +spent.toFixed(1), rate: ac && ac.sampleRate, voices: rig ? rig.voices.filter((v) => v.end > now).length : 0, loops: rig ? [...rig.loops, ...rig.rivals.map((v) => v.loop)].filter((l) => l.name).map((l) => l.name) : [], bytes: Object.values(made).reduce((s, b) => s + b.length * b.numberOfChannels * 4, 0) }),
    };
    /** The same sound more than once in a row, each on its own time. */
    function sayAgain(name, gain, rate, wait) { last[name] = null; say(name, gain, rate, 0, wait); }
    if (ac && on) { try { build(); } catch { rig = null; } } wake(); return api;
}
