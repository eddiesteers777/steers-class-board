/* ==========================================
   Anchor Board — from one place of the Student hub's world to the next (Dec 24 2026, QUEUE 375). The town and My Path are pages of their own, each with its own 3D, so between them the
   ferry really crosses (js/ride.js), and the place it goes to is made while it does. Before the ferry's first picture, after Skip, and where there is no ride (less motion, no 3D), a
   picture of the ferry and a few words stand there instead: never an empty screen.
   The zip line to the fair's island (js/fairRide.js, QUEUE 387) is drawn by the two places themselves, so between them there is only the picture and the words.

   makeCrossing({ way: "out" | "home", look, cls, lamps, calm, by: "zip" (left out: the ferry), words (instead of the usual ones), pic (which place's picture, instead of the usual one) }) -> {
     up() -> a promise: the ferry is on the screen, or won't be. What comes next is made from here on, so the ride starts at once
     breathe() -> a promise for after the ride's next picture: whoever is making the next place gives it a turn between two heavy steps
     land() -> a promise: the next place is ready. Settles when the ferry is there: "there", "skip" (they skipped it) or "" (there was no ride)
     end()  it all goes, softly. Every page that is given one ends it, whatever happens; if nobody does, it goes by itself.
   }
   Nothing in here saves or fetches. Only one at a time: a new one ends the one before.
========================================== */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/** The ride gets this long to show itself, and the place it goes to this long to be ready. */
const SOON = 7000, LATEST = 45000;
let now = null;
/** Pictures of the places, for the moment before one is there: pic(element, id) hangs it behind the words. Taken from the real thing (tools/hub/harbor/art.sh); a place with none keeps plain navy. */
const PICS = ["arcade", "ward", "town", "ferry", "fair", "park", "karts"];
export const pic = (e, id) => { const yes = PICS.includes(id); e.classList.toggle("cx-pic", yes); if (yes) e.style.setProperty("--pic", "url(\"" + new URL("../art/harbor/" + id + ".webp?v=1", import.meta.url).href + "\")"); };

export function makeCrossing(o) {
    if (now) now.end(true);
    const out = o.way !== "home", zip = o.by === "zip", say = o.words ? [o.words, o.words, o.words] : zip ? (out ? ["The zip line to the fair", "Getting the fair ready", "On the way to the fair"] : ["The zip line back to town", "Getting the town ready", "On the way back to town"]) : out ? ["The ferry to My Path", "Getting your islands ready", "On the ferry to My Path"] : ["The ferry back to town", "Getting the town ready", "On the ferry back to town"], box = el("div", "cx"), card = el("div", "cx-card"), words = el("p", null, say[0]); let ride = null, dead = false, why = null, isUp = false;
    card.setAttribute("role", "status"); card.append(el("i", "hb-spin"), words); box.setAttribute("role", "region"); box.setAttribute("aria-label", say[2]); pic(card, o.pic ? o.pic : !zip ? "ferry" : out ? "fair" : "town"); box.append(card); document.body.append(box); document.body.classList.add("cx-on");
    let settle, came, shown; const ready = new Promise((f) => { settle = f; }), over = new Promise((f) => { came = f; }), first = new Promise((f) => { shown = f; });
    /** The ride is over, or never was. The picture of the ferry comes back over its last one until the next place is there. */
    const done = (w) => { if (why != null) return; why = w; if (w !== "there") { words.textContent = say[1]; box.classList.remove("riding"); } shown(); came(w); };
    const late = setTimeout(() => { if (!isUp) done(""); }, SOON), last = setTimeout(() => end(), LATEST);
    if (o.calm || zip) done("");
    else import("./ride.js?v=21").then((m) => (dead || why != null ? null : m.openRide(box, { way: out ? "out" : "home", look: o.look, cls: o.cls, lamps: o.lamps || {}, ready, skip: true, on: { done: (w) => done(w === "there" ? "there" : "skip") } }))).then((r) => {
        if (!r) return; if (dead || why != null) { r.end(); return; } ride = r; isUp = true; box.classList.add("riding"); const b = box.querySelector(".rd-skip"); if (b) b.focus({ preventScroll: true }); shown();
    }).catch((e) => { console.warn("The ferry's ride didn't open:", e); done(""); });
    function end(cut) {
        if (dead) return; dead = true; clearTimeout(late); clearTimeout(last); settle(); done(why || ""); if (now === api) now = null; if (!now) document.body.classList.remove("cx-on"); const gone = () => { if (ride) ride.end(); box.remove(); };
        if (cut === true || o.calm) gone(); else { if (ride) ride.pause(true); box.classList.add("bye"); setTimeout(gone, 260); }
    }
    const api = now = { up: () => first, breathe: () => (ride && !dead && why == null ? ride.breathe() : new Promise((f) => setTimeout(f, 0))), land() { settle(); return over; }, end, get why() { return why; }, get riding() { return isUp && why == null; } };
    return api;
}
/** The one that is on now, if any, goes. */
export const endCrossing = () => { if (now) now.end(); };
