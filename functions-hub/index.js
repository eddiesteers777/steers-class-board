/* ==========================================
   Anchor Board — Student hub server (Firebase Cloud Functions, 2nd gen, codebase "hub").
   One callable, hub, for the student's page (hub.html) and the teacher's Student codes page (codes.html).
   What each request does is in hub.js; the rules (names, codes, lockout, progress) are in core.js.

   Its own codebase on purpose: it needs no API key or secret, so it deploys by itself
   (.github/workflows/deploy-hub.yml, "firebase deploy --only functions:hub") and never touches functions/.
   Cost: Blaze plan, pay as you go. A class period of sign-ins is a few hundred reads and a few cents a month at most.
========================================== */
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createHash } from "node:crypto";
import { makeHub, HubError } from "./hub.js";

initializeApp();
const db = getFirestore();

// Same check as functions/index.js and firestore.rules (keep OWNER_HASHES the same as js/accessRules.js).
const OWNER_HASHES = ["f7765647c872fc9185968a516a7f6cefb0d9cd969eafa480429a37b9f3243e08"];
async function approved(token) {
    const email = String(token.email || "").trim().toLowerCase();
    if (!email || token.email_verified !== true) return false;
    if (OWNER_HASHES.includes(createHash("sha256").update(email).digest("hex"))) return true;
    return (await db.doc("access/" + email).get()).exists;
}

const store = {
    async get(p) { const s = await db.doc(p).get(); return s.exists ? s.data() : null; },
    set: (p, d) => db.doc(p).set(d),
    merge: (p, d) => db.doc(p).set(d, { merge: true }),
    del: (p) => db.doc(p).delete(),
    async query(c, filters) {
        let q = db.collection(c); filters.forEach(([f, v]) => { q = q.where(f, "==", v); });
        return (await q.limit(200).get()).docs.map((x) => ({ id: x.id, data: x.data() }));
    },
    tx: (p, fn) => db.runTransaction(async (t) => {
        const ref = db.doc(p), s = await t.get(ref), { data, out } = fn(s.exists ? s.data() : null);
        if (data) t.set(ref, data);
        return out;
    }),
};
const handle = makeHub(store, { approved });

export const hub = onCall({ region: "us-central1", memory: "256MiB", timeoutSeconds: 30, maxInstances: 10 }, async (req) => {
    try { return await handle(req.data, req.auth); }
    catch (e) {
        if (e instanceof HubError) throw new HttpsError(e.code, e.message);
        console.error("hub", e && e.stack || e);
        throw new HttpsError("internal", "Something went wrong. Try again in a minute.");
    }
});
