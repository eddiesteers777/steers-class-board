/* ==========================================
   Anchor Board — update a panel in place.
   morph(live, next) makes the children of `live` match the children of `next` (a freshly built,
   detached copy) by changing only what differs. Nodes that stay the same are kept, so the scroll
   spot, pictures, hover and running animations stay put instead of the whole panel being emptied
   and rebuilt (Dec 1: the Vault Raid Remote jumped and stuttered on every update).
   Rules: children are matched by position (and data-id or id when there is one). Handlers set as
   properties (onclick and friends) move to the kept node. A <details> keeps the open state the
   teacher gave it, a focused field keeps what is typed, and an <svg> is swapped whole only when
   its markup changes.
   Kept fields: the build's handlers close over the detached copy (`i.onchange = () => fn(i.checked)`,
   or a button reading `pick.value`). So the copy's value/checked/selectedIndex are pointed at the
   live field: reads and writes through the old variable reach what the teacher actually picked.
   ========================================== */
const HANDLERS = ["onclick", "onchange", "oninput", "onsubmit", "onkeydown", "onpointerdown", "onpointerup"];
const keyOf = (n) => (n.nodeType === 1 ? (n.getAttribute("data-id") || n.id || "") : "");
const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b);

export function morph(live, next) {
    const a = [...live.childNodes], b = [...next.childNodes];
    b.forEach((y, i) => {
        const x = a[i];
        if (!x) live.appendChild(y);
        else if (same(x, y)) patch(x, y);
        else live.replaceChild(y, x);
    });
    for (let i = b.length; i < a.length; i++) a[i].remove();
}

function patch(x, y) {
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
    if (x.nodeName.toLowerCase() === "svg") {
        const mk = y.outerHTML;
        if (x._mk !== mk) { y._mk = mk; x.replaceWith(y); }
        return;
    }
    const keepOpen = x.nodeName === "DETAILS";
    for (const { name, value } of [...y.attributes]) if (!(keepOpen && name === "open") && x.getAttribute(name) !== value) x.setAttribute(name, value);
    for (const { name } of [...x.attributes]) if (!(keepOpen && name === "open") && !y.hasAttribute(name)) x.removeAttribute(name);
    HANDLERS.forEach((h) => { if (x[h] !== y[h]) x[h] = y[h]; });
    const field = /^(INPUT|SELECT|TEXTAREA)$/.test(x.nodeName);
    if (field && document.activeElement === x) { link(x, y); return; }   // they're typing or picking: leave it alone
    morph(x, y);
    if (field) {
        if (x.value !== y.value) x.value = y.value;
        if (x.nodeName === "INPUT" && x.checked !== y.checked) x.checked = y.checked;
        if (x.disabled !== y.disabled) x.disabled = y.disabled;
        link(x, y);
    }
}

// Point the detached copy's live-state properties at the kept field (after it has been synced).
const LINKED = ["value", "checked", "selectedIndex"];
function link(x, y) {
    LINKED.forEach((k) => { if (k in x) Object.defineProperty(y, k, { configurable: true, get: () => x[k], set: (v) => { x[k] = v; } }); });
    y.focus = (...a) => x.focus(...a);
    y.blur = () => x.blur();
}
