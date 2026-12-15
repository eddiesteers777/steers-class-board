/* ==========================================
   Anchor Board — reference tools a student can open on an assignment (Dec 15, Eddie: "a multiplication chart for
   kids who need it" and "the formula sheet ... toggle on and off for certain tests, just like I would for a calculator").

   Who gets them:
     Multiplication chart  everyone on the assignment when the teacher picks Everyone (opts.mult), or a student with the
                           Multiplication chart accommodation (js/accom.js) on a quiz or test
     Formula sheet         everyone on the assignment, when the teacher picks Grade 7 or Grade 8 (opts.ref)
   The page keeps one state object so an open tool stays open across questions: { open: "mult"|"ref"|"", hi: [r, c] }.
   Only one tool is open at a time (the calculator included): opening one closes the others.

   The formula sheets are Anchor Board's own, written from the grade 7 and grade 8 math standards (area, circles,
   volume, the Pythagorean theorem, slope, simple interest) with the usual unit conversions. They are not a copy of any
   state's test sheet; a teacher's state sheet may list a little more or less. Nothing here names a state.
========================================== */

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const SV = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + "</svg>";
const ICO = {
    mult: SV('<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M3.5 9.5h17M9.5 3.5v17"/><path d="M13 13l4 4M17 13l-4 4"/>'),
    ref: SV('<path d="M6 3.5h9l4 4v13H6z"/><path d="M15 3.5v4h4"/><path d="M9 12h7M9 15.5h7M9 19h4"/>'),
    x: SV('<path d="M6 6l12 12M18 6L6 18"/>'),
};

/* A formula's text: ^2 and ^3 become raised numbers, _1 and _2 small ones, "1/2" a fraction. Plain text otherwise. */
function fx(t) {
    const s = el("span", "ttF");
    String(t).split(/(\^[23]|_[12]|\{[^}]+\/[^}]+\})/).forEach((p) => {
        if (!p) return;
        if (p[0] === "^") s.append(el("sup", null, p.slice(1)));
        else if (p[0] === "_") s.append(el("sub", null, p.slice(1)));
        else if (p[0] === "{") { const [a, b] = p.slice(1, -1).split("/"), f = el("span", "ttFr"); f.append(fx(a), fx(b)); f.setAttribute("aria-label", a + " over " + b); s.append(f); }
        else s.append(p);
    });
    return s;
}

const AREA = [
    ["Rectangle", "A = lw"], ["Parallelogram", "A = bh"], ["Triangle", "A = {1/2}bh"], ["Trapezoid", "A = {1/2}h(b_1 + b_2)"],
];
const CIRCLE = [["Circle area", "A = πr^2"], ["Circumference", "C = 2πr  or  C = πd"], ["Pi", "π ≈ 3.14  or  {22/7}"]];
export const SHEETS = {
    g7: { title: "Grade 7 formula sheet", parts: [
        ["Area", AREA],
        ["Circles", CIRCLE],
        ["Volume and surface area", [["Right prism", "V = Bh   (B = area of the base)"], ["Rectangular prism", "V = lwh"], ["Cube", "V = s^3"], ["Surface area", "SA = the sum of the areas of all the faces"]]],
        ["Money", [["Simple interest", "I = prt"]]],
    ] },
    g8: { title: "Grade 8 formula sheet", parts: [
        ["Volume", [["Cylinder", "V = πr^2h"], ["Cone", "V = {1/3}πr^2h"], ["Sphere", "V = {4/3}πr^3"], ["Right prism", "V = Bh   (B = area of the base)"]]],
        ["Right triangles", [["Pythagorean theorem", "a^2 + b^2 = c^2"]]],
        ["Lines", [["Slope", "m = {y_2 − y_1/x_2 − x_1}"], ["Slope-intercept form", "y = mx + b"]]],
        ["Circles", CIRCLE],
        ["Area", AREA],
    ] },
};
const CONV = [
    ["Length", ["1 foot = 12 inches", "1 yard = 3 feet", "1 mile = 5,280 feet", "1 meter = 100 centimeters", "1 kilometer = 1,000 meters", "1 inch = 2.54 centimeters"]],
    ["Weight and mass", ["1 pound = 16 ounces", "1 ton = 2,000 pounds", "1 kilogram = 1,000 grams"]],
    ["Capacity", ["1 cup = 8 fluid ounces", "1 pint = 2 cups", "1 quart = 2 pints", "1 gallon = 4 quarts", "1 liter = 1,000 milliliters"]],
    ["Time", ["1 hour = 60 minutes", "1 day = 24 hours", "1 year = 365 days = 52 weeks"]],
];

function sheetEl(key) {
    const sh = SHEETS[key], w = el("div", "ttSheet");
    sh.parts.forEach(([h, rows]) => {
        const sec = el("section", "ttSec"); sec.append(el("h4", null, h));
        rows.forEach(([n, f]) => { const r = el("div", "ttRow"); r.append(el("span", "ttN", n), fx(f)); sec.append(r); });
        w.append(sec);
    });
    const cv = el("section", "ttSec ttConv"); cv.append(el("h4", null, "Conversions"));
    const g = el("div", "ttConvG");
    CONV.forEach(([h, list]) => { const c = el("div"); c.append(el("b", null, h)); list.forEach((t) => c.append(el("span", null, t))); g.append(c); });
    cv.append(g); w.append(cv);
    return w;
}

function multEl(st) {
    const w = el("div", "ttMult"), hi = st.hi || null;
    const say = el("p", "ttSay"); say.setAttribute("aria-live", "polite");
    say.textContent = hi ? hi[0] + " × " + hi[1] + " = " + hi[0] * hi[1] : "Tap a box to see the fact";
    const t = el("table", "ttGrid"); t.setAttribute("aria-label", "Multiplication chart, 1 to 12");
    for (let r = 0; r <= 12; r++) {
        const tr = el("tr");
        for (let c = 0; c <= 12; c++) {
            if (r === 0 || c === 0) { const th = el("th", (hi && ((r === 0 && c === hi[1]) || (c === 0 && r === hi[0]))) ? "on" : "", r === 0 && c === 0 ? "×" : String(r || c)); th.scope = r === 0 ? "col" : "row"; tr.append(th); continue; }
            const td = el("td", hi ? (r === hi[0] && c === hi[1] ? "hit" : r === hi[0] || c === hi[1] ? "ln" : "") : "");
            const b = el("button", null, String(r * c)); b.type = "button"; b.setAttribute("aria-label", r + " times " + c + " is " + r * c);
            b.onclick = () => { st.hi = hi && hi[0] === r && hi[1] === c ? null : [r, c]; const nw = multEl(st); w.replaceWith(nw); };
            td.append(b); tr.append(td);
        }
        t.append(tr);
    }
    w.append(say, t);
    return w;
}

/**
 * The tool buttons for one screen. calc: the calculator element (from js/stuCalc.js) or null; calcSt its state.
 * want: { mult: bool, ref: "g7"|"g8"|"" }. st: { open, hi }. Returns the elements to put in the problem card's
 * tool row (the calculator first, as before).
 */
export function toolEls(calc, calcSt, want, st) {
    const out = [], boxes = [];
    const closeOthers = (keep) => {
        if (keep !== "calc" && calcSt && calcSt.open) { const c = document.querySelector(".dcalc.open .dcalcTg"); if (c) c.click(); else calcSt.open = false; }
        if (keep !== st.open && st.open) { st.open = ""; boxes.forEach((b) => b.paint()); }
    };
    if (calc) {
        // the calculator's own button opens it; opening it closes a tool that is open here
        calc.addEventListener("click", (e) => { const tg = e.target.closest && e.target.closest(".dcalcTg"); if (tg && calcSt && !calcSt.open && st.open) { st.open = ""; boxes.forEach((b) => b.paint()); } }, true);
        out.push(calc);
    }
    const tool = (key, label, body) => {
        const box = el("div", "dtk");
        box.paint = () => {
            const open = st.open === key; box.className = "dtk dtk-" + key + (open ? " open" : ""); box.replaceChildren();
            const tg = el("button", "dtkTg"); tg.type = "button"; tg.innerHTML = ICO[key]; tg.append(el("span", null, open ? "Hide " + label.toLowerCase() : label));
            tg.setAttribute("aria-expanded", String(open)); tg.title = open ? "Hide " + label.toLowerCase() : label;   // Dec 15 (Eddie): icon only, the name shows on hover
            tg.onclick = () => { if (open) { st.open = ""; box.paint(); return; } closeOthers(key); st.open = key; box.paint(); const p2 = box.querySelector(".dtkPanel"); if (p2) p2.focus({ preventScroll: true }); };
            box.append(tg);
            if (!open) return;
            const pn = el("div", "dtkPanel"); pn.setAttribute("role", "dialog"); pn.setAttribute("aria-label", key === "ref" ? SHEETS[want.ref].title : label);
            const hd = el("div", "dtkHead"); hd.append(el("b", null, key === "ref" ? SHEETS[want.ref].title : label));
            const x = el("button", "dtkX"); x.type = "button"; x.innerHTML = ICO.x; x.setAttribute("aria-label", "Close"); x.onclick = () => { st.open = ""; box.paint(); const t2 = box.querySelector(".dtkTg"); if (t2) t2.focus({ preventScroll: true }); };
            hd.append(x); pn.append(hd);
            const bd = el("div", "dtkBody"); bd.append(body()); pn.append(bd);
            pn.tabIndex = -1;
            box.append(pn);
        };
        // Escape closes it, from the panel or its button
        box.addEventListener("keydown", (e) => { if (e.key === "Escape" && st.open === key) { e.stopPropagation(); const x = box.querySelector(".dtkX"); if (x) x.click(); } });
        box.paint(); boxes.push(box); out.push(box);
    };
    if (want.mult) tool("mult", "Multiplication chart", () => multEl(st));
    if (want.ref && SHEETS[want.ref]) tool("ref", "Formula sheet", () => sheetEl(want.ref));
    if (st.open && !boxes.some((b) => b.classList.contains("open"))) st.open = "";   // the open tool isn't on this screen
    return out;
}
