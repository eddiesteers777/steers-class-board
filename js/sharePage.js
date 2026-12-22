/* ==========================================
   Anchor Board — a shared assignment, view only (share.html, Dec 15).
   Another teacher opens the link Eddie copied from Assignments > More > Share with a teacher. No sign-in: the page
   reads one doc, share/{token} (firestore.rules lets anyone read one by its token and nobody list them), and draws
   the questions the way students see them. Nothing is written. See js/shareAsg.js for what the copy holds.
========================================== */
import { db } from "./firebase.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { tokenFrom } from "./shareToken.js?v=2";
import { questionList, howItWorks } from "./shareView.js?v=2";

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const main = $("shMain");

function gone(title, why) {
    main.replaceChildren(); const p = el("div", "shgone"); p.append(el("b", null, title), document.createTextNode(why)); main.append(p);
    document.title = title + " | Anchor Board";
}

function draw(d) {
    const test = d.type === "test" || d.type === "quiz", qs = Array.isArray(d.qs) ? d.qs : [];
    document.title = (d.title || "Shared assignment") + " | Anchor Board";
    main.replaceChildren();
    const head = el("section", "shhead");
    head.append(el("h1", null, d.title || "Assignment"));
    const chips = el("ul", "shchips");
    [d.tl || "Assignment", d.cls, qs.length + (test ? (qs.length === 1 ? " question" : " questions") : (qs.length === 1 ? " skill" : " skills"))].filter(Boolean).forEach((t) => chips.append(el("li", null, t)));
    if (d.key) chips.append(el("li", "key", "Answer key included"));
    head.append(chips);
    head.append(el("p", "shnote", howItWorks(d.type)));
    main.append(head);
    const list = questionList(d);
    main.append(list);
    const pb = $("shPrint"); pb.hidden = false; pb.onclick = () => window.print();
}

async function start() {
    const token = tokenFrom(location.hash, location.search);
    if (!token) return gone("This link isn't complete", "Ask the teacher who shared it to copy the link again.");
    try {
        const s = await getDoc(doc(db, "share", token));
        if (!s.exists() || s.data().kind !== "share") return gone("This link is turned off", "The teacher who shared it turned it off, or it was never made. Ask them for a new link.");
        const d = s.data();
        // Dec 15: a class's teacher view link opens that class's dashboard
        if (d.scope === "class") { location.replace("class.html?t=" + encodeURIComponent(d.t || "") + "&c=" + encodeURIComponent(d.c || "") + "#tv=" + token); return; }
        draw(d);
    } catch (e) {
        gone("Couldn't open it", "Check the internet connection and reload the page. (" + ((e && e.code) || "connection") + ")");
    }
}
window.addEventListener("hashchange", start);
start();
