// node tools/voice/voice.test.mjs — the HD voice server's rules (functions-voice/core.js), no Firebase needed.
import { makeSpeak, parse, clean, ttsBody, CAP, MAX_CHARS, VOICES, DEFAULT_VOICE } from "../../functions-voice/core.js";
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };
const rejects = async (p, code, m) => { try { await p; ok(false, m + " (no error)"); } catch (e) { ok(e.code === code, m + " got " + e.code); } };

function memStore() {
    const d = {};
    return { d, async get(p) { return d[p] || null; }, async set(p, v) { d[p] = v; },
        async tx(p, fn) { const { data, out } = fn(d[p] || null); if (data) d[p] = { ...(d[p] || {}), ...data }; return out; } };
}

ok(clean("  a\n\tb  ") === "a b", "clean spaces");
const p = parse({ t: "What is 3 over 4?", v: "nope", r: 7 });
ok(p.v === DEFAULT_VOICE && p.r === 1 && p.voice === VOICES[DEFAULT_VOICE], "unknown voice and pace fall back");
ok(parse({ t: "x", r: 0.8 }).rate < 0.9, "slower pace");
ok(parse({ t: "x", v: "sulafat" }).key !== parse({ t: "x", v: "umbriel" }).key, "voice changes the key");
ok(parse({ t: "  x " }).key === parse({ t: "x" }).key, "same words, same key");
ok(ttsBody(p).audioConfig.audioEncoding === "MP3" && ttsBody(p).voice.name.includes("Chirp3-HD"), "request body");

let calls = 0;
const s = memStore(), synth = async () => { calls++; return "QUFB"; };
const speak = makeSpeak(s, synth, () => new Date("2026-12-16T12:00:00Z"));
await rejects(speak({ t: "hi" }, null), "unauthenticated", "needs sign-in");
await rejects(speak({ t: "" }, { uid: "a" }), "invalid-argument", "empty");
await rejects(speak({ t: "x".repeat(MAX_CHARS + 1) }, { uid: "a" }), "invalid-argument", "too long");
const a1 = await speak({ t: "What is 3 over 4?" }, { uid: "a" });
const a2 = await speak({ t: "What is 3 over 4?" }, { uid: "b" });
ok(a1.a === "QUFB" && !a1.c && a2.c && calls === 1, "made once, kept for everyone");
ok(s.d["voice/usage_2026-12"].n === 17, "counts characters made");
s.d["voice/usage_2026-12"].n = CAP - 5;
await rejects(speak({ t: "A new problem here" }, { uid: "a" }), "resource-exhausted", "monthly cap");
ok((await speak({ t: "What is 3 over 4?" }, { uid: "a" })).c, "kept audio still plays past the cap");
ok(calls === 1, "nothing made past the cap");
const s2 = memStore();
await rejects(makeSpeak(s2, async () => "")({ t: "hi" }, { uid: "a" }), "unavailable", "no audio");
ok(!s2.d["voice/" + parse({ t: "hi" }).key], "nothing kept when no audio");

console.log(pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
