/* ==========================================
   Anchor Board — the first-names switch, run once from the Rosters page (Dec 16, Eddie: "lets just use their first
   names"; js/firstNames.js has the rules and the tests).

   1. Reads every document this teacher has (teacher/{uid}/...) and every assignment, Fact Blitz check and paper scan
      they opened (asg/{code}, flu/{code}, scan/{code} and the students' entries under them).
   2. Saves all of it, untouched, as a backup file on this computer BEFORE anything changes.
   3. Writes back only the documents that held an old name, with every old name changed (rosters last).
      A student's own entry (…/p/{guest}) gets only its name changed: the rules allow nothing else (firestore.rules).
   4. Asks the Student hub server to move each student's code, tokens and sign-ins to the new name (tRename, Dec 22), then
      to take away what is left under names no longer on a list (tForget).
   5. Reads everything again and counts any old name still there.
   Then teacher/{uid}/settings/privacy gets firstNames: <time>.
========================================== */
import { db } from "./firebase.js";
import { waitForUser } from "./auth.js";
import { doc, collection, getDoc, getDocs, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import * as F from "./firstNames.js?v=2";

/** Every folder under teacher/{uid}/ the site writes (js/accountData.js plus the ones that list leaves out). */
export const TEACHER_COLS = ["acap", "asg", "attendance", "bank", "board", "cards", "catchup", "catchvid", "closeout", "clock", "codes",
    "data", "flu", "found", "games", "gb", "hubPaths", "hubReady", "keys", "modgroup", "paths", "planner", "plans", "profiles", "progress", "rosters",
    "screens", "seats", "settings", "sheets", "slides", "standards", "tally", "track", "tv", "walk", "weekfiles", "work"];
const SUBS = { asg: ["p", "s", "r", "f", "a"], flu: ["p", "s"], scan: ["p"] };

async function readCol(path, into) {
    const out = [];
    (await getDocs(collection(db, path))).docs.forEach((d) => { into[d.ref.path] = d.data(); out.push(d.ref.path); });
    return out;
}
/** The codes this teacher opened, from their own lists: [{ kind, code }]. */
function codesIn(backup, uid) {
    const out = new Map(), base = "teacher/" + uid + "/";
    const add = (kind, c) => { if (/^[1-9]\d{5}$/.test(String(c || ""))) out.set(kind + "/" + c, { kind, code: String(c) }); };
    ((backup[base + "asg/index"] || {}).list || []).forEach((x) => add("asg", x.code));
    ((backup[base + "flu/index"] || {}).list || []).forEach((x) => add("flu", x.code));
    ((backup[base + "work/scans"] || {}).list || []).forEach((x) => add("scan", x.code));
    Object.entries(backup).forEach(([p, d]) => { if (p.startsWith(base + "asg/a_") && d && d.code) add("asg", d.code); if (p.startsWith(base + "flu/a_") && d && d.code) add("flu", d.code); });
    return [...out.values()];
}
const isEntry = (path) => /^(asg|flu|scan)\/\d{6}\/p\/[^/]+$/.test(path);

function download(name, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

/**
 * Run the switch. overrides: { "5th|Layla S.": "Lay" }. say(text) reports each step. hubCall(data) calls the hub
 * server as the teacher (js/codesPage.js does the same). Resolves { changed, failed: [path], left: [path], hub }.
 */
export async function runSwitch({ overrides = {}, say = () => {}, hubCall = null, dryRun = false } = {}) {
    const user = await waitForUser(); if (!user) throw new Error("Sign in first.");
    const uid = user.uid, base = "teacher/" + uid + "/";
    const roster = await getDoc(doc(db, base + "rosters/all"));
    const plan = F.planNames((roster.exists() && roster.data().periods) || {}, overrides);
    if (Object.keys(plan.repeats).length) throw Object.assign(new Error("Two students in one period would have the same name."), { repeats: plan.repeats });
    if (plan.clash.length) throw new Error("Two students in different periods share a saved name; rename one on this page first.");

    // 1. read everything
    const backup = {};
    for (const c of TEACHER_COLS) { say("Reading " + c + "…"); await readCol(base + c, backup); }
    const codes = codesIn(backup, uid);
    for (const [i, { kind, code }] of codes.entries()) {
        say("Reading assignments and checks (" + (i + 1) + " of " + codes.length + ")…");
        const d = await getDoc(doc(db, kind + "/" + code)).catch(() => null);
        if (!d || !d.exists() || d.data().owner !== uid) continue;
        backup[kind + "/" + code] = d.data();
        for (const s of SUBS[kind]) await readCol(kind + "/" + code + "/" + s, backup).catch(() => []);
    }

    // 2. the backup, before anything changes
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
    if (!dryRun) download("Anchor Board backup before first names " + stamp + ".json", { at: Date.now(), uid, docs: backup });

    // 3. what changes
    const R = F.makeRenamer(plan), writes = [];
    Object.entries(backup).forEach(([path, data]) => {
        if (isEntry(path)) { const nm = R.str(data.nm); if (nm !== data.nm) writes.push({ path, nmOnly: nm }); return; }
        const r = F.renameDoc(data, R); if (r.changed) writes.push({ path, data: r.data });
    });
    writes.sort((a, b) => (a.path === base + "rosters/all") - (b.path === base + "rosters/all"));   // the roster last
    if (dryRun) return { changed: writes.length, writes, plan, read: Object.keys(backup).length };

    const failed = [];
    for (const [i, w] of writes.entries()) {
        if (i % 10 === 0) say("Changing names (" + (i + 1) + " of " + writes.length + ")…");
        try { if (w.nmOnly != null) await updateDoc(doc(db, w.path), { nm: w.nmOnly }); else await setDoc(doc(db, w.path), w.data); }
        catch (e) { failed.push(w.path + " (" + ((e && e.code) || "error") + ")"); }
    }

    // 4. the hub's codes under old names
    let hub = null;
    // Dec 22: codes, tokens, Store looks and sign-ins move to the new names first (they used to be wiped and start over);
    // tForget then clears what is left under names no longer on a list
    if (hubCall) { say("Moving Student hub records to the new names…"); try {
        let moved = 0;
        for (const [per, pairs] of Object.entries(plan.pairs)) {
            const moves = pairs.filter(([o, n]) => o !== n).map(([o, n]) => ({ f: { per, nm: o }, t: { per, nm: n } }));
            if (moves.length) moved += (await hubCall({ op: "tRename", moves })).moved || 0;
        }
        hub = Object.assign({ moved }, await hubCall({ op: "tForget" })); } catch (e) { hub = { err: (e && e.message) || "error" }; } }

    // 5. check
    say("Checking…");
    const after = {}, left = [];
    for (const w of writes) { const d = await getDoc(doc(db, w.path)).catch(() => null); if (d && d.exists()) after[w.path] = d.data(); }
    Object.entries(after).forEach(([p, d]) => { if (F.leftovers(d, plan).length) left.push(p); });
    if (!failed.length) await setDoc(doc(db, base + "settings/privacy"), { firstNames: Date.now(), firstNamesChanged: writes.length }, { merge: true });
    return { changed: writes.length - failed.length, failed, left, hub, read: Object.keys(backup).length };
}

/** The repeats the plan finds for this roster, before the switch: { per: [{ old, first }] } for the boxes on the page. */
export function repeatsOf(periods, overrides) {
    const plan = F.planNames(periods || {}, overrides || {}), out = {};
    Object.entries(plan.repeats).forEach(([per, names]) => {
        const set = new Set(names.map(F.normName));
        out[per] = plan.pairs[per].filter(([, n]) => set.has(F.normName(n))).map(([old, n]) => ({ old, first: n }));
    });
    return out;
}
