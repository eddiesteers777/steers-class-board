/* ==========================================
   Anchor Board — a shared assignment, view only (share.html, Dec 15).
   Another teacher opens the link Eddie copied from Assignments > More > Share with a teacher. No sign-in: the page
   reads one doc, share/{token} (firestore.rules lets anyone read one by its token and nobody list them), and draws
   the questions the way students see them. Nothing is written. See js/shareAsg.js for what the copy holds.
========================================== */
import { db } from "./firebase.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { tokenFrom } from "./shareToken.js?v=1";
import { withFigures } from "./figures.js?v=4";
import { mathText } from "./vaultCore.js?v=79";

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const mathEl = (tag, cls, text) => { const e = el(tag, cls); e.append(withFigures(text, mathText)); return e; };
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
    head.append(el("p", "shnote", test
        ? "Every student gets these questions, one at a time, with no feedback until the teacher releases results."
        : "Practice is mastery: students keep getting problems on each skill until they reach the number right shown. Below are sample problems from each skill. Each student gets them in their own order."));
    main.append(head);
    const list = el("ol", "shqs");
    qs.forEach((q, k) => {
        const li = el("li", "shq"), top = el("div", "shqtop");
        top.append(el("span", "shqn", test ? "Question " + (k + 1) : "Skill " + (k + 1)));
        if (q.std) top.append(el("span", "shstd", q.std));
        if (q.bx) top.append(el("span", "shbx", "Bonus"));
        const meta = [];
        if (!test && q.name && q.name !== q.std) meta.push(q.name);
        if (!test && q.need) meta.push(q.need + " right to finish");
        if (!test && q.of > (q.items || []).length) meta.push((q.items || []).length + " of " + q.of + " problems shown");
        if (test && q.w > 1) meta.push(q.w + " points");
        if (meta.length) top.append(el("span", "shmeta", meta.join(" · ")));
        li.append(top);
        const items = el("ol", "shitems");
        (q.items || []).forEach((it) => {
            const row = el("li", "shitem");
            row.append(mathEl("div", "shtext", it.q));
            const ch = Array.isArray(it.ch) ? it.ch : [];
            if (ch.length) {
                const cl = el("ol", "shch");
                ch.forEach((c, i) => { const ci = el("li", d.key && it.a != null && String(c) === String(it.a) ? "ok" : null); ci.append(el("i", null, "ABCDEFGH"[i])); ci.append(mathEl("span", null, String(c))); cl.append(ci); });
                row.append(cl);
            }
            if (d.key && it.a != null && !ch.some((c) => String(c) === String(it.a))) { const a = el("p", "shans"); a.append(document.createTextNode("Answer: ")); a.append(mathText(String(it.a))); row.append(a); }
            items.append(row);
        });
        li.append(items);
        if (q.fresh) li.append(el("p", "shfresh", test ? "Fresh numbers: each student gets their own numbers on this question. This is one example." : "Uses fresh numbers too: each student also gets made-up problems like the examples here."));
        list.append(li);
    });
    main.append(list);
    const pb = $("shPrint"); pb.hidden = false; pb.onclick = () => window.print();
}

async function start() {
    const token = tokenFrom(location.hash, location.search);
    if (!token) return gone("This link isn't complete", "Ask the teacher who shared it to copy the link again.");
    try {
        const s = await getDoc(doc(db, "share", token));
        if (!s.exists() || s.data().kind !== "share") return gone("This link is turned off", "The teacher who shared it turned it off, or it was never made. Ask them for a new link.");
        draw(s.data());
    } catch (e) {
        gone("Couldn't open it", "Check the internet connection and reload the page. (" + ((e && e.code) || "connection") + ")");
    }
}
window.addEventListener("hashchange", start);
start();
