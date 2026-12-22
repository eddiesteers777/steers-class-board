/* ==========================================
   Anchor Board — early access: is this account on the approved list? (rules: js/accessRules.js)

   checkAccess(user) reads access/{email} from the server and answers
     "owner" | "approved" | "waiting" | "unknown" | "guest".
   Only "waiting" (the server said this email is not on the list) sends anyone to waiting.html.
   Offline, a slow connection, or rules that aren't live yet all answer "unknown" and change nothing.
   An answer of owner or approved is remembered on this device (anchor-access:uid) for the top bar link.

   The Teacher access page (access.html) uses the rest: the list, add, remove, and the waitlist.
========================================== */
import { db } from "./firebase.js";
import { doc, getDocFromServer, getDocsFromServer, collection, setDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { cleanEmail, decideAccess } from "./accessRules.js?v=1";
import { planOf, gamesPageOk, GAMES_HOME, PLANS } from "./plans.js?v=1";

const memoKey = (uid) => "anchor-access:" + uid;
export function rememberedAccess(uid) { try { return localStorage.getItem(memoKey(uid)) || ""; } catch { return ""; } }

async function sha256hex(s) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

/** Where this signed-in account stands. Never rejects. One server read per account per page load (the sign-in
    check and the board both ask): a later call gets the same answer unless again is true after a "can't tell". */
const asked = new Map();
export function checkAccess(user, again) {
    if (!user) return Promise.resolve("unknown");
    const k = user.uid || "", had = asked.get(k);
    if (had && !(again && had.r === "unknown")) return had.p;
    const e = { r: "", p: null }; e.p = askAccess(user).then((r) => { e.r = r; return r; }); asked.set(k, e);
    return e.p;
}
async function askAccess(user) {
    if (user.isAnonymous) return "guest";
    const email = cleanEmail(user.email);
    const verified = user.emailVerified === true && !!email;
    let hash = "", entry = "error", data = null;
    try { hash = email ? await sha256hex(email) : ""; } catch { /* no crypto: can't be the owner here */ }
    let r = decideAccess({ anonymous: false, verified, hash, entry: "error" });
    if (r !== "owner" && email) {
        try { const s = await withTimeout(getDocFromServer(doc(db, "access", email)), 6000); entry = s.exists(); data = entry ? s.data() : null; }
        catch { entry = "error"; }   // permission-denied (rules not live yet), offline or slow: can't tell
        r = decideAccess({ anonymous: false, verified, hash, entry });
    }
    if (r === "owner" || r === "approved") keepPlan(user.uid, planOf(data, r === "owner"));
    try {
        if (r === "owner" || r === "approved") localStorage.setItem(memoKey(user.uid), r);
        else if (r === "waiting") localStorage.removeItem(memoKey(user.uid));
    } catch { /* storage unavailable */ }
    return r;
}

/* ---------- plans (js/plans.js, Dec 21) ----------
   A games account (Games Free, Games Plus) that opens any other page of the site goes to the games home. Every other
   account answers "full" here and nothing changes for it. */
const planKey = (uid) => "anchor-plan:" + uid, plans = new Map();
function keepPlan(uid, plan) {
    plans.set(uid, plan);
    try { if (plan.k === "full") localStorage.removeItem(planKey(uid)); else localStorage.setItem(planKey(uid), plan.k); } catch { /* storage unavailable */ }
    if (plan.k !== "full" && typeof location !== "undefined" && !gamesPageOk(location.pathname)) location.replace(GAMES_HOME);
}
/** This account's plan, once checkAccess has answered. Offline: the one this device remembers for a games account; null when it can't be told. */
export async function myPlan(user) {
    const a = await checkAccess(user); if (plans.has(user.uid)) return plans.get(user.uid);
    if (a === "waiting") return null;
    let k = ""; try { k = localStorage.getItem(planKey(user.uid)) || ""; } catch { /* storage unavailable */ }
    return k && PLANS[k] ? PLANS[k] : rememberedAccess(user.uid) ? PLANS.full : null;
}

/* ---------- the Teacher access page (owner only; the rules refuse anyone else) ---------- */
const ms = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : Number(t) || 0);

export async function listApproved() {
    const q = await getDocsFromServer(collection(db, "access"));
    return q.docs.map((d) => ({ email: d.id, at: ms(d.data().at), from: d.data().from || "added", note: d.data().note || "", plan: d.data().plan || "" }))
        .sort((a, b) => b.at - a.at);
}
/** plan: "" (the full Anchor Board), "games" or "plus" (js/plans.js). Saving an address again changes its plan. */
export async function approve(email, from = "added", note = "", plan = "") {
    const e = cleanEmail(email); if (!e) throw new Error("not an email address");
    const data = { email: e, at: serverTimestamp(), from: from === "waitlist" ? "waitlist" : "added" };
    const n = String(note || "").trim().slice(0, 80); if (n) data.note = n;
    if (plan === "games" || plan === "plus") data.plan = plan;
    await gameHost(e, data.plan || null);
    await setDoc(doc(db, "access", e), data);
    return e;
}
export async function removeApproved(email) { const e = cleanEmail(email) || String(email); await deleteDoc(doc(db, "access", e)); await gameHost(e, null); }
/** A games account runs its live games in the Realtime Database (js/gameStore.js), whose rules can't read access/{email}, so the plan is noted there too. */
async function gameHost(email, plan) {
    const k = email.replace(/\./g, ","); if (/[#$[\]/]/.test(k)) { if (plan) throw new Error("this address can't be used for a games account"); return; }
    const { rtdb } = await import("./roomsRt.js?v=4"), d = await rtdb(); if (!d) { if (plan) throw new Error("no live game database"); return; }
    const R = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js"), p = R.set(R.ref(d, "gameHosts/" + k), plan);
    if (plan) await withTimeout(p, 8000); else await withTimeout(p, 8000).catch(() => {});   // a full account never needed the note
}

export async function listWaitlist() {
    const q = await getDocsFromServer(collection(db, "waitlist"));
    return q.docs.map((d) => { const w = d.data(); return { id: d.id, email: w.email || "", name: w.name || "", grades: w.grades || "", subject: w.subject || "", board: w.board || "", device: w.device || "", note: w.note || "", at: ms(w.at) }; });
}
export async function clearWaitlistEntry(id) { await deleteDoc(doc(db, "waitlist", id)); }
