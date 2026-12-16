/* ==========================================
   Anchor Board — HD read-aloud voice (Firebase Cloud Functions, 2nd gen, codebase "voice").
   One callable, speak, used by the speaker button on student pages (js/readAloud.js).
   The rules (which voices, the monthly cap, keeping audio) are in core.js.

   Its own codebase, like functions-hub: no API key or secret. It calls Google Cloud Text-to-Speech as the
   project's own service account. Needs (once): the Blaze plan, and the "Cloud Text-to-Speech API" turned on
   in Google Cloud for this project. Deploy: .github/workflows/deploy-voice.yml ("firebase deploy --only functions:voice").
   Cost: free up to Google's 1 million characters a month; core.js stops at 900,000 and pages fall back to the device voice.
========================================== */
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { makeSpeak, VoiceError } from "./core.js";

initializeApp();
const db = getFirestore();
const cred = applicationDefault();

const store = {
    async get(p) { const s = await db.doc(p).get(); return s.exists ? s.data() : null; },
    set: (p, d) => db.doc(p).set(d),
    tx: (p, fn) => db.runTransaction(async (t) => {
        const ref = db.doc(p), s = await t.get(ref), { data, out } = fn(s.exists ? s.data() : null);
        if (data) t.set(ref, data, { merge: true });
        return out;
    }),
};

async function synth(body) {
    const { access_token } = await cred.getAccessToken();
    const res = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", {
        method: "POST",
        headers: { Authorization: "Bearer " + access_token, "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    if (!res.ok) { console.error("tts", res.status, (await res.text()).slice(0, 300)); throw new VoiceError("unavailable", "The HD voice could not be reached."); }
    return (await res.json()).audioContent;
}

const speakIt = makeSpeak(store, synth);

export const speak = onCall({ region: "us-central1", memory: "256MiB", timeoutSeconds: 30, maxInstances: 5 }, async (req) => {
    try { return await speakIt(req.data, req.auth); }
    catch (e) {
        if (e instanceof VoiceError) throw new HttpsError(e.code, e.message);
        console.error("speak", e && e.stack || e);
        throw new HttpsError("internal", "Something went wrong.");
    }
});
