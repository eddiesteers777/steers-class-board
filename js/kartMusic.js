/* ==========================================
   Anchor Board — the band of kart country (Dec 26 2026, QUEUE 404): the tunes, written for this game, and the player that turns them into sound. Nothing recorded, nothing borrowed: every tune is the notes below.
   Numbers only (no Web Audio, no page), so node can check that the bars add up and the notes fit their chords (tools/hub/kart-sound.test.mjs).

     SONGS      roam (free drive: sunny, D, 104 beats a minute, 40 bars, and the second time round other instruments play it), race (E minor, 148, 40 bars; the last lap is the same tune two steps higher and a tenth faster),
                win (three bars at the finish), garage (slow and soft, G, 88, 16 bars), fair (the fairground organ's waltz, D: heard from far away)
     A song: { bpm, beats, swing, form: [the parts in order], parts: { A: { ch, lines, drums, bass, comp, arp } } }
       ch       a chord for each bar; "G,A" is half a bar of each
       lines    tunes: { ins, bars: ["F#4.3 A4.3 -.2 ..."] }: a note and how many sixteenths it lasts, - for a rest. ins (and vol) may be two: the first time round, and the second
       drums    a pattern in DRUMS, 16 steps: X loud, x middling, . barely, - nothing
       bass     R 3 5 7 8 the notes of the chord, A a step below the next chord's root, _ hold on
       comp     chords: [instrument, pattern, lowest note]    arp: [instrument, pattern of 0 to 5: which note of the chord, counted up from the lowest note]
     score(song, pass) -> { bars, steps, start, data }   the whole song as a flat list of numbers, so playing it makes no garbage
     makeTape(kit) -> { learn(song, pass), load(song, { fast, up }), mix(n), cut(l, r) }   mixes one bar at a time by plain adding, into the lists that js/kartSound.js then plays end to end. A bar is one thing to play however
                many instruments are in it, which is why the music costs a weak Chromebook almost nothing; and each bar is laid over the last by a hair, so there is no gap and no click between them.
========================================== */
import { RATE } from "./kartSoundBake.js?v=1";
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (s) => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); if (!m) throw new Error("no such note: " + s); return NAMES[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12 * (+m[3] + 1); };
const KINDS = { "": [0, 4, 7], m: [0, 3, 7], 6: [0, 4, 7, 9], 7: [0, 4, 7, 10], 9: [0, 4, 7, 10, 14], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], "7sus": [0, 5, 7, 10], m7b5: [0, 3, 6, 10], m6: [0, 3, 7, 9] };
export const chord = (s) => { const m = /^([A-G][#b]?)(.*)$/.exec(s), t = KINDS[m[2]]; if (!t) throw new Error("no such chord: " + s); return { root: midi(m[1] + "1") % 12, tones: t }; };

/* ---------- the beats ---------- */
const DRUMS = {
    sun: { kick: "X-----x-X-x-----", snare: "----X-x-----X---", hat: "x-.-x-.-x-.-x-.-", shaker: ".x.o.x.o.x.o.x.o" },
    sun2: { kick: "X--x--x-X-----x-", snare: "----X-x-----X--.", hat: "x-.-x-.-x-.-x---", open: "--------------x-", shaker: ".x.o.x.o.x.o.x.o" },
    glide: { kick: "X-------X--x----", snare: "----X-------X---", tamb: "--x---x---x---x-", shaker: "x.o.x.o.x.o.x.o." },
    beach: { kick: "X-----x-X-------", block: "x--x---x--x-x---", shaker: "x.o.x.o.x.o.x.o." },
    fill: { kick: "X-----x-X-------", snare: "----X-x-x-------", tomh: "----------xX----", toml: "------------X-xX", hat: "x-.-x-.---------", crash: "" },
    go: { kick: "X---X---X---X---", snare: "----X-x-----X---", hat: "x-x-x-x-x-x-x-x-", shaker: ".x.x.x.x.x.x.x.x" },
    go2: { kick: "X---X-x-X---X---", snare: "----X-------X--x", hat: "x-x-x-x-x-x-x---", open: "--------------x-", shaker: ".x.x.x.x.x.x.x.x" },
    wide: { kick: "X-----X-X-----X-", snare: "----X-------X---", tamb: "x-X-x-X-x-X-x-X-", open: "--x---x---x---x-" },
    toms: { kick: "X---X---X---X---", tomh: "x--x--x---------", toml: "--------x--x--x-", shaker: "x.x.x.x.x.x.x.x." },
    roll: { kick: "X---X---X-------", snare: "x-x-x-xxx.x.xxxX", tomh: "--------X-x-----", toml: "------------X-X-" },
    hush: { kick: "x-----------x---", block: "----x-------x---", shaker: "o.x.o.x.o.x.o.x." },
    end: { kick: "X-------X-------", snare: "X---X-x-X-x-X-X-", crash: "X---------------" }, stop: { kick: "X---------------", crash: "X---------------" },
    waltz: {},
};
const HIT = { X: 1, x: 0.7, o: 0.5, ".": 0.3 };

/* ---------- the tunes ---------- */
const A8 = "maj9", roamA = "D" + A8 + " G9 D" + A8 + " G9 Bm7 E9 G,A7 D6";
export const SONGS = {
    roam: {
        bpm: 104, beats: 4, swing: 0.13, key: 2, form: ["A", "A2", "B", "A3", "C"], parts: {
            A: { ch: roamA, drums: ["sun", "sun2"], last: "fill", bass: ["R--R--5-8---5-A-", "R--R--5-8-5---A-"], comp: [["chick", "--x-.-x---x-.-x-", 57]], lines: [
                { ins: ["marimba", "twang"], vol: 1, bars: ["F#4.3 A4.3 B4.2 A4.4 -.4", "-.2 B4.2 A4.2 F4.2 D4.6 -.2", "F#4.3 A4.3 B4.2 D5.6 -.2", "E5.2 D5.2 B4.2 F4.4 G4.2 -.4", "D5.3 C#5.3 B4.2 F#4.4 -.2 F#4.2", "G#4.3 B4.3 D5.2 E5.6 -.2", "D5.2 B4.2 G4.4 C#5.2 A4.2 E4.4", "D4.6 -.2 A4.2 B4.2 D5.2 -.2"] },
                { ins: "twang", vol: 0.7, bars: ["", "-.10 D3.2 F3.2 G3.2", "", "-.12 F3.2 D3.2", "", "-.12 E3.2 G#3.2", "", "-.8 D3.2 F#3.2 A3.4"] }] },
            A2: { ch: roamA, drums: ["sun", "sun2"], bass: ["R--R--5-8---5-A-", "R--R--5-8-5---A-"], comp: [["chick", "--x-.-x---x-.-x-", 57], ["organ", "----x_____------", 60]], lines: [
                { ins: ["marimba", "twang"], vol: 1, bars: ["F#4.3 A4.3 B4.2 A4.4 -.4", "-.2 B4.2 A4.2 F4.2 G4.6 -.2", "F#4.3 A4.3 B4.2 D5.4 F#5.2 -.2", "E5.2 D5.2 B4.4 A4.2 F4.2 -.4", "F#5.3 E5.3 D5.2 B4.4 -.2 D5.2", "E5.3 D5.3 B4.2 G#4.6 -.2", "G4.2 B4.2 D5.4 E5.2 C#5.2 A4.4", "D5.10 -.6"] },
                { ins: "twang", vol: 0.7, bars: ["", "-.12 F3.2 G3.2", "", "-.12 G3.2 F3.2", "", "-.12 G#3.2 E3.2", "", "-.10 A3.2 F#3.2 D3.2"] }] },
            B: { ch: "Gmaj7 F#m7 Em7 A7 Gmaj7 F#m7,B7 Em7 C7,A7", drums: ["glide"], last: "fill", bass: ["R-----5-8-----A-", "R-----5-8---5-A-"], comp: [["organ", "x_______________", 55], ["chick", "----x-------x-.-", 60]], arp: ["marimba", "0-2-1-3-2-4-1-3-", 62, 0.42], lines: [
                { ins: ["whistle", "vibes"], vol: [1, 1.5], bars: ["B4.8 D5.4 F#5.4", "E5.6 C#5.2 A4.8", "G4.4 B4.4 E5.6 D5.2", "C#5.4 E5.4 G5.6 -.2", "F#5.6 D5.2 B4.8", "A4.4 C#5.4 D#5.4 F#5.4", "G5.6 F#5.2 E5.4 B4.4", "E5.4 Bb4.4 A4.4 C#5.4"] }] },
            A3: { ch: roamA, drums: ["sun", "sun2"], last: "fill", bass: ["R--R--5-8---5-A-", "R-5-8-5-R--R--A-"], comp: [["chick", "--x-.-x---x-.-x-", 57], ["brass", "----------x-x---", 59]], lines: [
                { ins: ["twang", "marimba"], vol: 1, bars: ["F#4.3 A4.3 B4.2 A4.4 -.4", "-.2 B4.2 A4.2 F4.2 D4.6 -.2", "F#4.3 A4.3 B4.2 D5.6 -.2", "E5.2 D5.2 B4.2 F4.4 G4.2 -.4", "D5.3 C#5.3 B4.2 F#4.4 -.2 F#4.2", "G#4.3 B4.3 D5.2 E5.6 -.2", "D5.2 B4.2 G4.4 C#5.2 A4.2 E4.4", "D4.6 -.2 A4.2 B4.2 D5.2 -.2"] },
                { ins: "marimba", vol: 0.55, bars: ["A4.3 D5.3 F#5.2 D5.4 -.4", "", "A4.3 D5.3 F#5.2 A5.6 -.2", "", "F#5.3 E5.3 D5.2 B4.4 -.4", "B4.3 D5.3 G#5.2 B5.6 -.2", "G5.2 D5.2 B4.4 E5.2 C#5.2 A4.4", "F#4.6 -.10"] }] },
            C: { ch: "Bm7 E9 Bm7 E9 G D Em7 A7", drums: ["beach"], last: "fill", bass: ["R_____--5-_-8---", "R_____--8-_-5-A-"], comp: [["organ", "x_______x_______", 55]], arp: ["marimba", "3-10-13-4-31-01-", 62, 0.6], lines: [
                { ins: ["twang", "whistle"], up: [0, 12], vol: 1, bars: ["B3.3 D4.3 E4.2 F#4.8", "-.4 E4.2 F#4.2 G#4.4 B4.4", "A4.3 F#4.3 E4.2 D4.8", "-.4 B3.2 D4.2 E4.8", "G4.3 B4.3 D5.2 B4.8", "A4.3 F#4.3 D4.2 F#4.8", "G4.4 E4.4 B4.6 G4.2", "A4.4 G4.4 E4.4 C#4.4"] }] },
        },
    },
    race: {
        bpm: 148, beats: 4, swing: 0, key: 4, form: ["A", "A2", "B", "A3", "C"], parts: {
            A: { ch: "Em7 Em7 G A C D Em7 B7", drums: ["go", "go2"], last: "roll", crash: true, bass: ["R-R-R-R-8-R-5-A-", "R-R-R-R-5-R-8-A-"], comp: [["chick", "--x---x---x--xx-", 57]], lines: [
                { ins: ["twang", "twang"], vol: 1.1, bars: ["B4.3 E5.3 D5.2 B4.2 A4.2 B4.4", "-.2 G4.2 A4.2 B4.2 D5.3 B4.3 A4.2", "B4.3 G4.3 D5.2 B4.4 -.4", "C#5.3 A4.3 E5.2 C#5.4 E5.4", "G5.6 E5.2 C5.4 E5.4", "F#5.6 D5.2 A4.4 D5.4", "E5.3 D5.3 B4.2 G4.4 E4.4", "F#4.4 A4.4 B4.4 D#5.4"] }] },
            A2: { ch: "Em7 Em7 G A C D E E", drums: ["go", "go2"], last: "roll", bass: ["R-R-R-R-8-R-5-A-", "R-R-R-R-5-R-8-A-"], comp: [["chick", "--x---x---x--xx-", 57], ["organ", "x___--x_x___----", 59]], lines: [
                { ins: ["twang", "brass"], vol: 1.1, bars: ["B4.3 E5.3 D5.2 B4.2 A4.2 B4.4", "-.2 G4.2 A4.2 B4.2 E5.3 D5.3 B4.2", "B4.3 G4.3 D5.2 G5.4 -.4", "E5.3 C#5.3 A4.2 C#5.4 E5.4", "G5.6 E5.2 C5.4 E5.4", "A5.6 F#5.2 D5.4 F#5.4", "E5.3 G#5.3 B5.2 G#5.4 E5.4", "E5.8 -.4 B4.2 D5.2"] }] },
            B: { ch: "C D Bm7 Em7 C D G B7", drums: ["wide"], last: "roll", crash: true, bass: ["R---R-R-5---8-A-"], comp: [["organ", "x_______________", 55]], arp: ["marimba", "0-1-2-3-2-1-2-1-", 64, 0.55], lines: [
                { ins: ["brass", "whistle"], vol: 1, bars: ["E5.6 G5.2 E5.8", "F#5.6 A5.2 F#5.8", "D5.4 F#5.4 B5.8", "G5.4 E5.4 B4.8", "C5.4 E5.4 G5.6 E5.2", "A5.4 F#5.4 D5.4 F#5.4", "G5.6 D5.2 B4.4 D5.4", "D#5.4 F#5.4 A5.4 B5.4"] }] },
            A3: { ch: "Em7 Em7 G A C D Em7 B7", drums: ["go2", "go"], last: "roll", crash: true, bass: ["R-R-R-R-8-R-5-A-", "R-R-8-R-5-R-8-A-"], comp: [["chick", "--x---x---x--xx-", 57], ["brass", "x-----------x-x-", 59]], lines: [
                { ins: ["organ", "marimba"], vol: [2, 0.95], bars: ["B4.3 E5.3 D5.2 B4.2 A4.2 B4.4", "-.2 G4.2 A4.2 B4.2 D5.3 B4.3 A4.2", "B4.3 G4.3 D5.2 B4.4 -.4", "C#5.3 A4.3 E5.2 C#5.4 E5.4", "G5.6 E5.2 C5.4 E5.4", "F#5.6 D5.2 A4.4 D5.4", "E5.3 D5.3 B4.2 G4.4 E4.4", "F#4.4 A4.4 B4.4 D#5.4"] },
                { ins: "twang", vol: 0.8, bars: ["E3.4 G3.2 A3.2 B3.4 -.4", "", "G3.4 B3.4 D4.4 -.4", "", "C3.4 E3.4 G3.4 -.4", "", "E3.4 G3.4 B3.4 -.4", ""] }] },
            C: { ch: "Am7 D G C F#m7b5 B7 Em7 B7", drums: ["toms"], last: "roll", bass: ["R---R---5---R-A-", "R---5---8---5-A-"], comp: [["organ", "x___x___x___x___", 57]], lines: [
                { ins: ["marimba", "organ"], vol: [0.9, 2], bars: ["A4.2 C5.2 E5.2 C5.2 G5.4 E5.4", "F#5.2 D5.2 A4.2 D5.2 F#5.8", "B4.2 D5.2 G5.2 D5.2 F#5.4 D5.4", "E5.2 C5.2 G4.2 C5.2 E5.8", "A4.4 C5.4 E5.4 A5.4", "B5.4 A5.4 F#5.4 D#5.4", "E5.6 B4.2 G4.4 B4.4", "F#4.2 A4.2 B4.2 D#5.2 F#5.2 D#5.2 B4.4"] },
                { ins: "twang", vol: 0.8, bars: ["", "-.8 D3.4 F#3.4", "", "-.8 C3.4 E3.4", "", "-.8 B3.4 A3.4", "", ""] }] },
        },
    },
    win: { bpm: 148, beats: 4, swing: 0, key: 4, once: "garage", form: ["A"], parts: { A: { ch: "E C,D E E", drums: ["end", "roll", "stop", "waltz"], bass: ["R-R-R---R---A---", "R-R-R-R-R-R-A---", "R_______________", "----------------"], comp: [["organ", "x___x___x_______", 59]], lines: [{ ins: "brass", vol: 1, bars: ["B4.2 B4.2 E5.4 G#5.4 E5.4", "G5.4 E5.4 A5.4 F#5.4", "B5.14 -.2", ""] }, { ins: "marimba", vol: 0.9, bars: ["G#4.2 G#4.2 B4.4 E5.4 B4.4", "E5.4 C5.4 F#5.4 D5.4", "G#5.14 -.2", ""] }] } } },
    garage: { bpm: 88, beats: 4, swing: 0.16, key: 7, form: ["A", "B"], parts: {
        A: { ch: "Gmaj7 Em9 Am7 D9 Bm7 E7 Am7 D7sus,D7", drums: ["hush"], bass: ["R_____--5_--8---", "R_____--5_----A-"], comp: [["organ", "x_______________", 55], ["chick", "------x-----x---", 60]], lines: [{ ins: ["vibes", "marimba"], vol: [1.4, 0.9], bars: ["D5.4 B4.2 -.2 G4.4 -.4", "-.4 F#4.2 G4.2 B4.6 -.2", "C5.4 A4.2 -.2 E4.4 -.4", "-.4 E4.2 F#4.2 A4.6 -.2", "D5.4 F#5.2 -.2 E5.2 D5.6", "B4.4 G#4.2 -.2 E4.8", "A4.2 B4.2 C5.4 E5.4 -.4", "D5.8 C5.4 A4.4"] }] },
        B: { ch: "Cmaj7 Bm7 Am7 G6 Cmaj7 Cm6 Bm7,E7 Am7,D9", drums: ["hush"], bass: ["R_____--5_--8---", "R_____--5_----A-"], comp: [["organ", "x_______________", 55], ["chick", "------x-----x---", 60]], arp: ["marimba", "----0-2-----1-3-", 60, 0.35], lines: [{ ins: ["vibes", "whistle"], vol: [1.4, 0.8], bars: ["G4.6 E4.2 B4.8", "A4.6 F#4.2 D4.8", "E4.4 G4.4 C5.4 B4.4", "B4.10 -.6", "E5.6 D5.2 B4.4 G4.4", "Eb5.6 C5.2 A4.8", "D5.4 B4.4 G#4.4 B4.4", "C5.4 E5.4 F#5.4 -.4"] }] } } },
    fair: { bpm: 126, beats: 3, swing: 0, key: 2, form: ["A", "B"], parts: {
        A: { ch: "D D A7 A7 Em A7 D D", drums: ["waltz"], bass: ["R___--------", "5___--------"], ins: "pipes", comp: [["pipes", "----x_--x_--", 57]], lines: [{ ins: "pipes", vol: 0.9, bars: ["F#5.4 A5.4 F#5.4", "D5.6 E5.2 F#5.4", "G5.4 E5.4 C#5.4", "A4.8 -.4", "B4.4 E5.4 G5.4", "F#5.6 E5.2 C#5.4", "D5.4 F#5.4 A5.4", "D6.8 -.4"] }] },
        B: { ch: "G G D B7 Em A7 D D", drums: ["waltz"], bass: ["R___--------", "5___--------"], ins: "pipes", comp: [["pipes", "----x_--x_--", 57]], lines: [{ ins: "pipes", vol: 0.9, bars: ["B5.4 G5.4 D5.4", "B5.6 A5.2 G5.4", "A5.4 F#5.4 D5.4", "D#5.4 F#5.4 B5.4", "G5.4 B5.4 E5.4", "C#5.4 E5.4 A5.4", "D5.4 C#5.2 D5.2 E5.2 F#5.2", "D5.8 -.4"] }] } } },
};

/* ---------- from words to numbers ---------- */
export const INS = ["marimba", "twang", "chick", "bass", "organ", "whistle", "brass", "vibes", "pipes", "kick", "snare", "hat", "open", "shaker", "tamb", "block", "tomh", "toml", "clap", "crash"];
/** A tune's bar: "F#4.3 -.2" -> [[step, note, how long]]. */
export function tune(bar) { let at = 0; const l = []; for (const w of bar.split(" ").filter(Boolean)) { const i = w.lastIndexOf("."), n = +w.slice(i + 1); if (w[0] !== "-") l.push([at, midi(w.slice(0, i)), n]); at += n; } l.steps = at; return l; }
/** The notes of a chord from the lowest one allowed, going up. */
const climb = (c, low, n) => { const l = []; for (let m = low; l.length < n; m++) if (c.tones.some((t) => (c.root + t) % 12 === m % 12)) l.push(m); return l; };
export const chordsOf = (part) => part.ch.split(" ").map((b) => b.split(",").map(chord));
const WIDE = 5;   // numbers for each note: step, instrument, midi, loudness, how many steps it lasts
export function score(song, pass = 0) {
    const steps = song.beats * 4, start = [0], out = [], bars = song.form.flatMap((id) => chordsOf(song.parts[id]).map((ch, i, l) => ({ p: song.parts[id], i, n: l.length, ch }))); let wob = 7; const soft = () => 0.94 + 0.12 * ((wob = (wob * 73) % 101) / 101);
    const swung = (s) => (s % 2 === 1 ? s + song.swing * 2 : s), put = (s, ins, m, g, len) => out.push(swung(s), INS.indexOf(ins), m, g * soft(), len), name = (v) => (Array.isArray(v) ? v[pass % v.length] : v);
    bars.forEach(({ p, i, n, ch }, b) => {
        const at = (s) => ch[Math.min(ch.length - 1, Math.floor((s / steps) * ch.length))], next = bars[(b + 1) % bars.length].ch[0], D = DRUMS[i === n - 1 && p.last ? p.last : p.drums[i % p.drums.length]];
        for (const [ins, pat] of Object.entries(D)) for (let s = 0; s < pat.length; s++) if (HIT[pat[s]]) put(s, ins, 0, HIT[pat[s]], 16); if (p.crash && i === 0) put(0, "crash", 0, 0.8, 32);
        const held = (pat, s) => { let k = s + 1; while (k < pat.length && pat[k] === "_") k++; return k - s; };
        { const pat = p.bass[i % p.bass.length]; let q = 0; for (let s = 0; s < pat.length; s++) if (/[R3578A]/.test(pat[s])) { let c = at(s); if (ch.length > 1 && s >= steps / 2 && !q) { q = 1; } const root = 28 + ((c.root - 4 + 12) % 12), k = pat[s], m = k === "R" ? root : k === "8" ? root + 12 : k === "5" ? root + (c.tones.includes(6) ? 6 : 7) : k === "A" ? 28 + ((next.root - 4 + 12) % 12) + ((28 + ((next.root - 4 + 12) % 12)) > root ? -1 : 1) * (next.root === c.root ? 0 : 1) : root + (c.tones[k === "3" ? 1 : 3] || 0); let len = 1; while (s + len < pat.length && pat[s + len] === "_") len++; put(s, p.ins || "bass", m + (p.ins ? 12 : 0), k === "R" ? 1 : 0.8, len > 1 ? len : 1.8); } }
        for (const [ins, pat, low] of p.comp || []) for (let s = 0; s < pat.length; s++) if (HIT[pat[s]]) { const c = at(s), len = held(pat, s), half = ch.length > 1 && s < steps / 2 && s + len > steps / 2, play = (cc, s0, l0) => { const v = climb(cc, low, 4).filter((m) => cc.tones.length < 4 || m % 12 !== cc.root).slice(0, 3); v.forEach((m) => put(s0, ins, m, HIT[pat[s]] * 0.7, l0)); }; play(c, s, half ? steps / 2 - s : len); if (half) play(at(steps / 2), steps / 2, s + len - steps / 2); }
        if (p.arp) { const [ins, pat, low, vol] = p.arp; for (let s = 0; s < pat.length; s++) if (/\d/.test(pat[s])) put(s, ins, climb(at(s), low, 6)[+pat[s]], vol * (s % 4 ? 0.75 : 1), 3); }
        for (const L of p.lines) { const w = L.bars[i]; if (w) for (const [s, m, len] of tune(w)) put(s, name(L.ins), m + (L.up ? L.up[pass % 2] : 0), name(L.vol) * (s % 4 ? 0.88 : 1), len); }
        start.push(out.length / WIDE);
    });
    return { bars: bars.length, steps, start: Int32Array.from(start), data: Float32Array.from(out) };
}

/* ---------- the player ---------- */
const SIZE = 1 << 18, MASK = SIZE - 1;
/** How much of each bar lies over the next, in samples. */
export const LAP = 96;
export function makeTape(kit, rate = RATE) {
    const L = new Float32Array(SIZE), R = new Float32Array(SIZE), scores = {}, slow = RATE / rate; let song = null, now = null, pass = 0, bar = 0, from = 0, note = 0, frames = 0, step = 0, shift = 0, over = false;
    const list = INS.map((id) => kit[id]), aim = () => { frames = Math.round(step * now.steps); note = now.start[bar]; };
    const read = (id, p) => scores[id + p] || (scores[id + p] = score(SONGS[id], p)), turn = () => { now = read(song.id, pass % 2); };
    function add(o) {
        const D = now.data, q = list[D[o + 1]], m = D[o + 2] + (q.drum ? 0 : shift); let s = q.list[0]; if (!q.drum) for (const c of q.list) if (Math.abs(c.base - m) < Math.abs(s.base - m)) s = c;
        const x = s.x, sp = (q.drum ? 1 : 2 ** ((m - s.base) / 12)) * slow, end = x.length - 2, rel = Math.round(q.rel * rate), hold = q.drum ? 1e9 : Math.round(D[o + 4] * step * 0.96), n = Math.min(Math.floor(end / sp), hold + rel, SIZE - frames - LAP * 2 - 64), g = (D[o + 3] * q.gain) / 32767, pan = (q.pan + 1) * Math.PI * 0.25, gl = g * Math.cos(pan), gr = g * Math.sin(pan);
        let i = (from + Math.round(D[o] * step)) & MASK, p = 0, k = 0; const calm = Math.min(n, hold); for (; k < calm; k++) { const a = p | 0, v = x[a] + (x[a + 1] - x[a]) * (p - a); L[i] += v * gl; R[i] += v * gr; p += sp; i = (i + 1) & MASK; }
        for (let e = 1, d = 1 / rel; k < n; k++) { e -= d; const a = p | 0, v = (x[a] + (x[a + 1] - x[a]) * (p - a)) * e * e; L[i] += v * gl; R[i] += v * gr; p += sp; i = (i + 1) & MASK; }
    }
    return {
        /** Writes a song's two passes out ahead of time, so that starting it takes no moment. */
        learn(id, p) { read(id, p); },
        /** From the top. fast: how many times quicker; up: half steps higher. */
        load(id, { fast = 1, up = 0, skip = 0 } = {}) { song = SONGS[id]; song.id = id; shift = up; pass = 0; over = false; turn(); bar = skip % now.bars; step = (rate * 60) / (song.bpm * fast) / 4; L.fill(0); R.fill(0); from = LAP; aim(); },
        /** Adds up to n more notes; true when the bar is whole. */
        mix(n = 1e9) { if (!song || over) return false; const end = now.start[bar + 1]; while (note < end && n-- > 0) add(note++ * WIDE); return note >= end; },
        /** The bar (and the hair before it) into l and r; gives back how many numbers, or 0 when the song is over. */
        cut(l, r) {
            const n = frames + LAP, a = from - LAP; for (let i = 0; i < n; i++) { const k = (a + i) & MASK, e = i < LAP ? i / LAP : i >= frames ? (n - i) / LAP : 1; l[i] = L[k] * e; r[i] = R[k] * e; } for (let i = 0; i < frames; i++) { const k = (a + i) & MASK; L[k] = 0; R[k] = 0; } for (let i = n; i < l.length && i < n + 256; i++) l[i] = r[i] = 0;
            from = (from + frames) & MASK; if (++bar >= now.bars) { bar = 0; if (song.once) over = true; else { pass++; turn(); } } const done = frames; aim(); return done;
        },
        get over() { return over; }, get then() { return song && song.once; }, where: () => ({ song: song && song.id, bar, pass }), longest: () => Math.ceil((rate * 60 * 4) / 88) + LAP + 8,
    };
}
