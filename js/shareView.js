/* ==========================================
   Anchor Board — the questions of a shared assignment, drawn read only (Dec 15). Used by share.html (one assignment)
   and by the Class Page's teacher view (class.html?…#tv=<token>, every open assignment of that class).
   d: { type, key, qs: [{ std, name, need, of, w, bx, fresh, items: [{ q, ch, a? }] }] } (js/shareAsg.js shareDoc).
   Brings its own styles, so either page can use it.
========================================== */
import { withFigures } from "./figures.js?v=4";
import { mathText } from "./vaultCore.js?v=79";

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const mathEl = (tag, cls, text) => { const e = el(tag, cls); e.append(withFigures(text, mathText)); return e; };
export const isTestType = (t) => t === "test" || t === "quiz";

function css() {
    if (document.getElementById("shv-css")) return;
    const st = document.createElement("style"); st.id = "shv-css";
    st.textContent = `
.shqs{list-style:none;margin:0;padding:0;display:grid;gap:14px}
.shq{background:#fff;color:#13254A;border-radius:18px;padding:18px 20px;box-shadow:0 8px 24px rgba(3,12,35,.18);break-inside:avoid;text-align:left}
.shqtop{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 12px;margin-bottom:8px}
.shqn{font-family:"Bricolage Grotesque",system-ui,sans-serif;font-weight:750;font-size:19px;color:#081B45}
.shstd{font-size:13px;font-weight:700;color:#081B45;background:#EAF0FA;border-radius:999px;padding:4px 10px}
.shmeta{font-size:14px;color:#5A6B8C}
.shbx{font-size:13px;font-weight:700;color:#081B45;background:#F2B33D;border-radius:999px;padding:4px 10px}
.shitems{list-style:none;margin:0;padding:0}
.shitem{padding:12px 0;border-top:1px solid #DCE5F2}
.shitem:first-child{border-top:0;padding-top:4px}
.shtext{font-size:18px;line-height:1.5}
.shtext .fig{color:#081B45;--fig-bg:#F6F9FD;max-width:min(100%,26em)}
.shch{margin:10px 0 0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.shch li{display:flex;align-items:center;gap:10px;font-size:17px;border:1.5px solid #DCE5F2;border-radius:12px;padding:10px 12px;min-height:46px}
.shch li i{font-style:normal;font-weight:700;font-size:14px;color:#081B45;background:#EAF0FA;border-radius:999px;width:26px;height:26px;display:inline-grid;place-items:center;flex:none}
.shch li.ok{border-color:#1F9D61;background:#EAF7F0}
.shch li.ok i{background:#1F9D61;color:#fff}
.shans{margin:10px 0 0;font-size:16px;font-weight:600;color:#146C43}
.shfresh{font-size:14px;color:#5A6B8C;margin:8px 0 0;font-style:italic}
.shq .frac{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;font-size:.85em;line-height:1.1;margin:0 .1em}
.shq .frac>span:first-child{border-bottom:.08em solid currentColor;padding:0 .15em}
.shq .gsup{font-size:.62em;vertical-align:super;line-height:0}
@media (max-width:520px){.shq{padding:14px;border-radius:14px}.shtext{font-size:17px}}
@media print{.shq{box-shadow:none;border:1px solid #bbb}}`;
    document.head.append(st);
}

/** The questions as an <ol>. */
export function questionList(d) {
    css();
    const test = isTestType(d.type), qs = Array.isArray(d.qs) ? d.qs : [];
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
    return list;
}
/** One line on how this kind of assignment works, for the teacher reading it. */
export const howItWorks = (type) => (isTestType(type)
    ? "Every student gets these questions, one at a time, with no feedback until the teacher releases results."
    : "Practice is mastery: students keep getting problems on each skill until they reach the number right shown. Below are sample problems from each skill. Each student gets them in their own order.");
