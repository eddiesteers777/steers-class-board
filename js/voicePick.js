/* ==========================================
   Anchor Board — pick the most natural English voice a device offers for read-aloud (pure, no page needed;
   tested in tools/board/readaloud.test.mjs). Used by js/readAloud.js.
   Ranks speechSynthesis voices: natural/neural/premium voices first (Edge "Online (Natural)", Apple Premium/Enhanced,
   Chrome's Google voices, Android's Google voices), soft-sounding names a little higher, and keeps out the
   robotic ones (eSpeak, Windows desktop voices) and Apple's novelty voices (Bubbles, Zarvox...).
========================================== */

const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|organ|pipe organ|princess|ralph|superstar|trinoids|whisper|wobble|zarvox|fred|kathy|grandma|grandpa|rocko|shelley|eddy|flo|reed|sandy)\b/i;
const ROBOTIC = /espeak|\bzira\b|\bdavid\b|\bmark\b|\bhazel\b|\bgeorge\b|desktop/i;
const SOFT = /\b(ava|jenny|emma|aria|michelle|samantha|allison|susan|zoe|serena|libby|sonia|natasha|clara)\b/i;

const isEn = (v) => /^en([-_]|$)/i.test(v && v.lang || "");

/** A number: higher sounds more like a person. Below 0 means don't use it unless nothing else is there. */
export function voiceScore(v) {
    if (!v || !isEn(v)) return -1000;
    const n = String(v.name || "");
    if (NOVELTY.test(n)) return -500;
    let s = 0;
    if (/natural|neural/i.test(n)) s += 100;               // Edge / Windows 11 online natural voices, ChromeOS natural voices
    else if (/premium/i.test(n)) s += 95;                  // Apple premium
    else if (/enhanced/i.test(n)) s += 85;                 // Apple enhanced
    else if (/^google\b/i.test(n)) s += 70;                // Chrome's Google voices (online)
    else if (/^english\b|x-[a-z]{3}-(local|network)/i.test(n)) s += 65;   // Android's Google voices
    else if (/^(samantha|allison|ava|susan|serena|karen|moira|tessa|daniel)$/i.test(n.trim())) s += 50;   // Apple standard voices
    if (ROBOTIC.test(n)) s -= 120;
    if (SOFT.test(n)) s += 8;
    if (/female/i.test(n)) s += 4;
    if (/^en[-_]?us/i.test(v.lang)) s += 10; else if (/^en[-_]?(gb|au|ca)/i.test(v.lang)) s += 3;
    if (v.default) s += 1;
    return s;
}

/** English voices, most natural first (no repeats of the same name). */
export function rankVoices(list) {
    const seen = new Set();
    return [...(list || [])].filter((v) => isEn(v) && !seen.has(v.name) && seen.add(v.name))
        .map((v, i) => ({ v, s: voiceScore(v), i }))
        .filter((x) => x.s > -500)
        .sort((a, b) => b.s - a.s || a.i - b.i)
        .map((x) => x.v);
}

/** The voice to use: the one picked on this device (by name) if it's still there, else the most natural. */
export function bestVoice(list, picked) {
    const r = rankVoices(list);
    return (picked && r.find((v) => v.name === picked)) || r[0] || null;
}

/** The best voice that works with no internet (for when an online voice fails). */
export function offlineVoice(list) { return rankVoices(list).find((v) => v.localService) || null; }

/** A short name for the voice menu: "Ava", "US English", "UK woman", "Samantha". */
export function voiceLabel(v) {
    const n = String(v && v.name || "").trim();
    let m = n.match(/^Microsoft\s+(\w+)/i); if (m) return m[1];
    m = n.match(/^Google\s+(US|UK)\s+English\s*(Female|Male)?/i); if (m) return m[1].toUpperCase() + (m[2] ? (/^f/i.test(m[2]) ? " woman" : " man") : " English");
    m = n.match(/^(\w+)\s*\((premium|enhanced)\)/i); if (m) return m[1];
    if (/^english\b|x-[a-z]{3}-(local|network)/i.test(n)) return "This device";
    m = n.match(/^Chrome\s?OS\b.*?(\d+)?$/i); if (m) return "Chromebook" + (m[1] ? " " + m[1] : "");
    const short = n.replace(/\s*[-–(].*$/, "");
    return (short.length > 18 ? short.slice(0, 18).replace(/\s+\S*$/, "") : short) || "Voice";
}

/** Split words into sentence-sized pieces (decimals like 2.5 stay whole). Long pieces break at commas. */
export function chunks(text, max = 180) {
    const out = [];
    String(text || "").replace(/([.?!:])\s+/g, "$1\u0000").split("\u0000").forEach((p) => {
        p = p.trim(); if (!p) return;
        while (p.length > max) {
            let cut = p.lastIndexOf(", ", max); if (cut < max / 3) cut = p.lastIndexOf(" ", max); if (cut < 1) cut = max;
            out.push(p.slice(0, cut + 1).trim()); p = p.slice(cut + 1).trim();
        }
        if (p) out.push(p);
    });
    return out;
}
