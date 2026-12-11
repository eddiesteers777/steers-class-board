/* ==========================================
   Anchor Board — same name, two Chromebooks, on the Remote (Dec 11, test audit #1, Option B; Eddie: "Remote too").

   A "Chromebooks to check" fold on the Remote, shown only while a name waits: on an open quiz, test or corrections,
   two Chromebooks picked the same name (js/sameName.js). The teacher taps "This one is Ben" on the right one (its tag
   is on the student's screen): that one counts, the others on the name are told it isn't them. The decision goes in
   teacher/{uid}/codes/a_{assignment id}, the same place the Assignments page reads it, and each student's page is
   told at once (asg/{code}/f/{guest}.ck), so it works with the Assignments page closed.

   The Remote reads only what the teacher can already read: the assignment index, each open quiz, test and
   corrections' name list (its public doc), its student entries and its decisions.
========================================== */
import * as SN from "./sameName.js?v=2";

let api = null, box = null, body = null, count = null, on = false;
let index = [];
const W = new Map();   // assignment id -> { id, code, type, title, names, ents, dec, offs: [], told: Map }

export function mountCodes(a, anchor) {
    api = a; const { el } = a;
    box = el("details", "menu fold codesmenu"); box.id = "codesMenu"; box.open = true; box.hidden = true;
    const sum = el("summary", null, "Chromebooks to check "); count = el("span", "count codescount"); sum.appendChild(count); box.appendChild(sum);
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
    st.watch("asg/index", (s) => { if (s.pending) return; index = ((s.exists && s.data && s.data.list) || []).filter(Boolean); follow(); draw(); }, () => {});
}

/** Watch every open quiz, test and corrections; stop watching the rest. */
function follow() {
    const st = api.store(), want = new Set();
    index.forEach((m) => { if (m.code && m.status === "open" && !m.del && SN.gated(m)) want.add(m.id); });
    [...W.keys()].forEach((id) => { if (!want.has(id)) { W.get(id).offs.forEach((f) => { try { f(); } catch (e) { /* closed */ } }); W.delete(id); } });
    want.forEach((id) => {
        if (W.has(id)) return;
        const m = index.find((x) => x.id === id), w = { id, code: m.code, type: m.type, title: m.title || "Assignment", names: null, ents: null, dec: null, offs: [], told: new Map() };
        W.set(id, w);
        const upd = () => { tell(w); draw(); };
        w.offs.push(st.rooms.watch("asg/" + m.code, (s) => { if (s.exists && s.data) { w.names = s.data.names || {}; upd(); } }, () => {}));
        w.offs.push(st.rooms.watchAll("asg/" + m.code + "/p", (list) => { w.ents = list || []; upd(); }, () => {}));
        w.offs.push(st.watch(SN.decPath(id), (s) => { if (s.pending) return; w.dec = (s.exists && s.data) || {}; upd(); }, () => {}));
    });
}
const ready = (w) => w.names != null && w.ents != null && w.dec != null;

/** Names waiting on every open assignment: [{ w, n }] (n: one name and its Chromebooks). */
export function waiting(list) {
    const out = [];
    list.forEach((w) => { if (ready(w)) SN.waitingNames({ type: w.type }, w.ents, w.names, w.dec).forEach((n) => out.push({ w, n })); });
    return out;
}

/** Tell each student's page when it starts or stops waiting (only changes; the Assignments page does the same). */
function tell(w) {
    if (!ready(w)) return;
    const ts = SN.tells({ type: w.type }, w.ents, w.names, w.dec).filter((t) => w.told.get(t.id) !== t.ck);
    if (!ts.length) return;
    const st = api.store(), uid = st.rooms.uid();
    ts.forEach((t) => w.told.set(t.id, t.ck));
    const c = Object.fromEntries(ts.map((t) => [t.id, t.ck]));
    st.rooms.many(ts.map((t) => ({ path: "asg/" + w.code + "/f/" + t.id, data: { ck: t.ck }, merge: true })).concat([{ path: "teacher/" + uid + "/" + SN.decPath(w.id), data: { c }, merge: true }]))
        .catch(() => ts.forEach((t) => w.told.delete(t.id)));
}

const devLine = (x) => (x.picked ? "you picked this one · " : "") + x.n + " answered" + (x.done ? " · turned in" : "");

function draw() {
    if (!box) return;
    const items = waiting([...W.values()]);
    box.hidden = !items.length; count.textContent = items.length ? String(items.length) : "";
    // a dot on the Class tab, so a waiting name is seen from any tab of the Remote
    const tab = document.getElementById("rtab-class"); if (tab) { tab.classList.toggle("rtab-alert", items.length > 0); tab.title = items.length ? items.length + " name" + (items.length === 1 ? "" : "s") + " picked on two Chromebooks" : ""; }
    body.textContent = ""; if (!items.length) return;
    const { el } = api;
    body.appendChild(el("p", "codesnote", "Nothing goes to these Chromebooks and their answers don't count until you pick which one is the student. The tag is on the student's screen."));
    items.forEach(({ w, n }) => {
        const row = el("div", "codesrow"), first = n.nm.split(" ")[0];
        row.appendChild(el("span", null, (n.devs.length === 2 ? "Two" : n.devs.length) + " Chromebooks picked " + n.nm));
        row.appendChild(el("small", null, w.title));
        n.devs.forEach((x) => {
            const r = el("div", "codesdev"), b = el("button", "codesyes", "This one is " + first); b.type = "button";
            b.onclick = () => pick(w, n, x.entry.id, b);
            r.appendChild(el("span", null, "Chromebook " + x.tag + " · " + devLine(x))); r.appendChild(b); row.appendChild(r);
        });
        const both = el("button", "codesboth", (n.devs.length === 2 ? "Both are " : "All are ") + first + " (switched Chromebooks)"); both.type = "button";
        both.onclick = () => pick(w, n, null, both); row.appendChild(both);
        body.appendChild(row);
    });
}

async function pick(w, n, id, b) {
    const st = api.store(), uid = st.rooms.uid(), d = SN.pickWrites(n, id); b.disabled = true;
    w.dec = Object.assign({}, w.dec, { d: Object.assign({}, (w.dec || {}).d, d) }); tell(w); draw();
    try { await st.rooms.save("teacher/" + uid + "/" + SN.decPath(w.id), { d }, true); }
    catch (e) { b.disabled = false; alert("Couldn't save that. Check the connection and try again."); }
}
