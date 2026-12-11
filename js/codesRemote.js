/* ==========================================
   Anchor Board — student codes on the Remote (Dec 11, test audit #1; Eddie: "Remote too").

   A "Codes" fold on the Remote, shown only while a Chromebook is waiting: on an open quiz, test or corrections, a
   Chromebook that picked a student's name but whose student code didn't match (or had none) is held (js/stuCodes.js).
   The teacher taps "It's Ben" (everything done on it counts) or "Not Ben" (shut out of Ben's work there). The
   decision goes in teacher/{uid}/codes/a_{assignment id}, the same place the Assignments page reads it, and the
   student's page is told at once (asg/{code}/f/{guest}.ck).

   The Remote reads only what the teacher can already read: the teacher's codes, the assignment index, each open
   assignment's name list (its public doc) and its student entries.
========================================== */
import * as SC from "./stuCodes.js?v=1";

let api = null, box = null, body = null, count = null, on = false;
let codes = null, index = [];
const W = new Map();   // assignment id -> { code, type, title, names, ents, dec, offs: [] }
let unsubCodes = null, unsubIndex = null;

export function mountCodes(a, anchor) {
    api = a; const { el } = a;
    box = el("details", "menu fold codesmenu"); box.id = "codesMenu"; box.open = true; box.hidden = true;
    const sum = el("summary", null, "Codes to check "); count = el("span", "count codescount"); sum.appendChild(count); box.appendChild(sum);
    body = el("div", "codesbody"); box.appendChild(body);
    if (anchor && anchor.after) anchor.after(box); else document.querySelector(".rail").prepend(box);
    return box;
}

/** With the board's redraw: start watching once signed in on the Remote. */
export function syncCodes() {
    if (!api || !box) return;
    const st = api.store(), ok = api.mode() === "remote" && api.signedIn() && !!st && !!st.rooms;
    if (!ok) { box.hidden = true; return; }
    if (on) return;
    on = true;
    unsubCodes = st.watch(SC.PATH, (s) => { if (s.pending) return; codes = (s.exists && s.data) || {}; follow(); draw(); }, () => {});
    unsubIndex = st.watch("asg/index", (s) => { if (s.pending) return; index = ((s.exists && s.data && s.data.list) || []).filter(Boolean); follow(); draw(); }, () => {});
}

/** Watch every open quiz, test and corrections while codes are on; stop watching the rest. */
function follow() {
    const st = api.store(), want = new Set();
    if (codes && codes.on) index.forEach((m) => { if (m.code && m.status === "open" && !m.del && SC.gated(m)) want.add(m.id); });
    [...W.keys()].forEach((id) => { if (!want.has(id)) { W.get(id).offs.forEach((f) => { try { f(); } catch (e) { /* closed */ } }); W.delete(id); } });
    want.forEach((id) => {
        if (W.has(id)) return;
        const m = index.find((x) => x.id === id), w = { id, code: m.code, type: m.type, title: m.title || "Assignment", names: {}, ents: [], dec: null, offs: [] };
        W.set(id, w);
        w.offs.push(st.rooms.watch("asg/" + m.code, (s) => { if (s.exists && s.data) { w.names = s.data.names || {}; draw(); } }, () => {}));
        w.offs.push(st.rooms.watchAll("asg/" + m.code + "/p", (list) => { w.ents = list || []; draw(); }, () => {}));
        w.offs.push(st.watch(SC.decPath(id), (s) => { if (s.pending) return; w.dec = (s.exists && s.data) || {}; draw(); }, () => {}));
    });
}

/** Everything waiting, newest first. */
export function waiting(list, codesDoc) {
    const out = [];
    list.forEach((w) => {
        if (w.dec == null) return;
        SC.split({ type: w.type }, w.ents, w.names, codesDoc, w.dec).held.filter(SC.needsYou)
            .forEach((h) => out.push({ w, h, at: +(h.entry.data && h.entry.data.at) || 0 }));
    });
    return out.sort((a, b) => b.at - a.at);
}

function draw() {
    if (!box) return;
    const items = codes && codes.on ? waiting([...W.values()], codes) : [];
    box.hidden = !items.length; count.textContent = items.length ? String(items.length) : "";
    // a dot on the Class tab, so a waiting Chromebook is seen from any tab of the Remote
    const tab = document.getElementById("rtab-class"); if (tab) { tab.classList.toggle("rtab-alert", items.length > 0); tab.title = items.length ? items.length + " Chromebook" + (items.length === 1 ? "" : "s") + " to check (student codes)" : ""; }
    body.textContent = ""; if (!items.length) return;
    const { el } = api;
    body.appendChild(el("p", "codesnote", "Nothing goes to these Chromebooks and their answers don't count until you say who it is."));
    items.forEach(({ w, h }) => {
        const row = el("div", "codesrow"), who = h.nm || "a typed name", first = who.split(" ")[0];
        row.appendChild(el("span", null, who + " · " + SC.why(h)));
        row.appendChild(el("small", null, w.title));
        const yes = el("button", "codesyes", "It's " + first), no = el("button", "codesno", "Not " + first);
        yes.type = no.type = "button";
        yes.onclick = () => say(w, h, 1, yes);
        no.onclick = () => { if (confirm("Shut this Chromebook out of " + who + "'s work on “" + w.title + "”? Its answers won't count for " + who + ".")) say(w, h, 0, no); };
        const bb = el("div", "codesbtns"); bb.appendChild(yes); bb.appendChild(no); row.appendChild(bb); body.appendChild(row);
    });
}

async function say(w, h, v, b) {
    const st = api.store(), uid = st.rooms.uid(), id = h.entry.id; b.disabled = true;
    w.dec = Object.assign({}, w.dec, { d: Object.assign({}, (w.dec || {}).d, { [id]: { k: h.key, v } }) }); draw();
    try {
        await st.rooms.save("teacher/" + uid + "/" + SC.decPath(w.id), { d: { [id]: { k: h.key, v } } }, true);
        await st.rooms.save("asg/" + w.code + "/f/" + id, { ck: v ? "ok" : "no" }, true);
    } catch (e) { b.disabled = false; alert("Couldn't save that. Check the connection and try again."); }
}
