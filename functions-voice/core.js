/* Anchor Board voice server: the rules, kept apart from Firebase so they can be tested (tools/voice/voice.test.mjs).
   speak({ t, v, r }) turns a problem's words into Google's HD voice audio (Chirp 3: HD, Cloud Text-to-Speech).
   - Only the problem's words come in, never a name. Audio is kept by a hash of (voice, pace, words), so the
     same problem is made once and every later reading, in any class, costs nothing.
   - A monthly cap (CAP characters) keeps it inside Google's free 1 million characters a month. Past the cap,
     or on any failure, the student's page reads with the device's own voice instead. */
import { createHash } from "node:crypto";

// The voices a teacher can pick in the Aa menu (js/readAloud.js keeps the same list). Google's own words for each.
export const VOICES = {
    umbriel: "en-US-Chirp3-HD-Umbriel",          // man, easy-going
    achird: "en-US-Chirp3-HD-Achird",            // man, friendly
    sulafat: "en-US-Chirp3-HD-Sulafat",          // woman, warm
    vindemiatrix: "en-US-Chirp3-HD-Vindemiatrix", // woman, gentle
};
export const DEFAULT_VOICE = "umbriel";
export const PACES = { 1: 0.95, 0.8: 0.82 };     // Normal, Slower
export const MAX_CHARS = 900;                     // one problem with its choices
export const CAP = 900000;                        // characters made per month, under the free 1,000,000

export class VoiceError extends Error { constructor(code, msg) { super(msg); this.code = code; } }

export function clean(t) {
    return String(t == null ? "" : t).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
}

/** Checks the request; returns what to make. Throws VoiceError for a bad one. */
export function parse(data) {
    const d = data || {};
    const text = clean(d.t);
    if (!text) throw new VoiceError("invalid-argument", "Nothing to read.");
    if (text.length > MAX_CHARS) throw new VoiceError("invalid-argument", "Too long to read in one go.");
    const v = Object.prototype.hasOwnProperty.call(VOICES, d.v) ? d.v : DEFAULT_VOICE;
    const r = PACES[+d.r] ? +d.r : 1;
    const key = createHash("sha256").update(v + "|" + r + "|" + text).digest("hex").slice(0, 40);
    return { text, v, r, voice: VOICES[v], rate: PACES[r], key };
}

export const month = (now = new Date()) => now.toISOString().slice(0, 7);

/** The request Google's synthesize call takes. */
export function ttsBody({ text, voice, rate }) {
    return { input: { text }, voice: { languageCode: "en-US", name: voice }, audioConfig: { audioEncoding: "MP3", speakingRate: rate } };
}

/**
 * makeSpeak(store, synth): store = { get(path), set(path, data), tx(path, fn) }, synth(body) -> base64 MP3.
 * Returns speak(data, auth) -> { a: base64 MP3, c: true when it came from the kept copy }.
 */
export function makeSpeak(store, synth, now = () => new Date()) {
    return async function speak(data, auth) {
        if (!auth || !auth.uid) throw new VoiceError("unauthenticated", "Sign in first.");
        const p = parse(data);
        const kept = await store.get("voice/" + p.key);
        if (kept && kept.a) return { a: kept.a, c: true };
        const n = p.text.length;
        const ok = await store.tx("voice/usage_" + month(now()), (cur) => {
            const used = (cur && cur.n) || 0;
            if (used + n > CAP) return { data: null, out: false };
            return { data: { n: used + n }, out: true };
        });
        if (!ok) throw new VoiceError("resource-exhausted", "The HD voice is resting for the month.");
        const a = await synth(ttsBody(p));
        if (!a) throw new VoiceError("unavailable", "No audio came back.");
        await store.set("voice/" + p.key, { a, n, v: p.v, t: now().toISOString() });
        return { a, c: false };
    };
}
