/* ==========================================
   Anchor Board — how detailed the Arcade's outside is on this device (Dec 23 2026): High, Medium or Low. It starts from what the device looks able to do, goes down by
   itself when pictures come slowly, and never goes back and forth: a level it had to leave is not tried again.

   makeLevel(o) -> level. o: { gl (the hall's own graphics context), slot (where this device's level is kept, or null: nowhere), start (a level, for tests) }
     level.k           0 High, 1 Medium, 2 Low (0 is best, as with js/hall3d.js tier)
     level.is          LEVELS[k]: { name, sharp (at most this many dots a pixel), dots (and this many in all) }
     level.on(fn)      fn(k, is) now, and again each time it changes. Gives back a function that stops it. A part of the scene does what it must for k and compiles nothing.
     level.frame(gap, ts)  once for each picture drawn outside while something moves: how long since the last one, and the time now, both in ms. true: it is looking after a slow
                       device. false: slow at Low, so whoever asked has to help in another way.
     level.pause()     the next few seconds are no fair test (a door is open, a tab came back)
     level.unseen()    nobody is looking at the outside: the only moment it may go up, once, and only when the start was a guess that turned out too careful
     level.lower(k)    something else found the device slow (js/hall3d.js settle): no better than k from here on
     level.set(k)      the student picked one (null: by itself again). A pick is never changed by slow pictures
   guess(name, more) -> { k, why }: the start, from the graphics chip's name. Numbers only, so tools/hub/out-level.test.mjs runs it in node.
   Kept on the device only: a level, never anything about the student.
========================================== */
export const LEVELS = [{ name: "High", sharp: 1.5, dots: 16e5 }, { name: "Medium", sharp: 1.5, dots: 10.5e5 }, { name: "Low", sharp: 1.25, dots: 6e5 }];
/** SLOW: a picture that took longer than this (under 28 a second). FAST: one that came in good time (48 or more). LOOK: how many pictures, or how many ms, make a fair test. REST: ms after a change before testing again. */
const SLOW = 36, FAST = 21, LOOK = [40, 2500], REST = 2500, GOOD = 5, KEPT = 21 * 864e5, VERSION = 1;

const NONE = /swiftshader|llvmpipe|softpipe|basic render|software/i,
    SMALL = /mali-?(4\d\d|t\d)|powervr|adreno[^0-9]*[2-5]\d\d|\bhd graphics *(\(|4\d\d|50\d|$|,)|videocore|tegra|geforce [2-7]\d\d\b/i,
    BIG = /iris|\barc\b|uhd graphics (6[2-9]\d|7\d\d)|rtx|gtx|radeon (rx|pro)|apple m\d|adreno[^0-9]*7[3-9]\d|adreno[^0-9]*8\d\d|mali-g(7[6-9]|[67]1\d|9\d\d)|immortalis|xclipse/i;
/** more: { cores, memory (GB, as the browser says it, at most 8) }, either one missing when the browser doesn't say. */
export function guess(name = "", { cores = 0, memory = 0 } = {}) {
    if (NONE.test(name)) return { k: 2, why: "no graphics chip", sure: true };
    let k = 1, why = "a chip it doesn't know", sure = false; if (BIG.test(name)) { k = 0; why = "a strong chip"; } else if (SMALL.test(name)) { k = 2; why = "an older chip"; } else if (/uhd graphics|mali-g|adreno|apple|radeon/i.test(name)) why = "a school Chromebook's kind of chip";
    if ((memory && memory <= 2) || (cores && cores <= 2)) { if (k < 2) { k++; why += ", with little memory or few cores"; } }
    return { k, why, sure };
}
/** The graphics chip's name, or "" when the browser keeps it to itself. */
export function chip(gl) { try { const e = gl.getExtension("WEBGL_debug_renderer_info"); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ""); } catch { return ""; } }

export function makeLevel({ gl = null, slot = "ab-outside-level", start = null } = {}) {
    const nav = globalThis.navigator || {}, first = gl ? guess(chip(gl), { cores: nav.hardwareConcurrency, memory: nav.deviceMemory }) : { k: 1, why: "nothing to go by" }, fns = new Set();
    const read = () => { try { const v = JSON.parse(localStorage.getItem(slot)); return v && v.v === VERSION && Date.now() - v.at < KEPT && LEVELS[v.k] ? v : null; } catch { return null; } }, write = () => { if (!slot || pick !== null) return; try { localStorage.setItem(slot, JSON.stringify({ v: VERSION, k, floor, at: Date.now() })); } catch { /* no room, or not allowed: it is only a head start */ } };
    const was = slot && start === null ? read() : null; let k = start !== null ? start : was ? was.k : first.k, floor = was ? was.floor : first.sure ? first.k : 0, pick = null, since = 0, n = 0, sum = 0, slow = 0, fast = 0, good = 0, went = [];   // floor: the best level still allowed: going down raises it for good
    const clear = () => { since = n = sum = slow = fast = 0; }, tell = () => fns.forEach((f) => f(k, LEVELS[k])), go = (to, why) => { if (to === k) return; k = to; went.push([k, why]); good = 0; clear(); tell(); };
    return {
        get k() { return k; }, get is() { return LEVELS[k]; }, on(fn) { fns.add(fn); fn(k, LEVELS[k]); return () => fns.delete(fn); },
        frame(gap, ts) {
            if (gap > 1500 || !(gap > 0)) return true; if (!since) { since = ts; return true; } if (ts - since < REST) return true;
            n++; sum += gap; if (gap > SLOW) slow++; if (gap < FAST) fast++; if (n < LOOK[0] && (n < 12 || sum < LOOK[1])) return true;
            const bad = slow > n * 0.5, well = fast > n * 0.85; n = sum = slow = fast = 0; if (!bad) { good = well ? good + 1 : 0; return true; }
            good = 0; if (pick !== null) return k < 2; if (k === 2) return false; floor = k + 1; go(k + 1, "slow"); write(); return true;
        },
        pause: clear,
        unseen() { clear(); if (pick === null && k > floor && good >= GOOD) { floor = k - 1; go(k - 1, "smooth"); write(); } else if (pick === null && good >= GOOD) write(); },   // floor: one step up at most
        lower(to) { to = Math.min(2, to); if (pick === null && to > floor) { floor = to; if (to > k) go(to, "the hall was slow"); write(); } },
        set(to) { pick = to === null || !LEVELS[to] ? null : to; if (pick !== null) go(pick, "picked"); else { const v = read(); go(v ? v.k : Math.max(floor, first.k), "by itself"); } },
        info: () => ({ k, name: LEVELS[k].name, start: first.k, why: was ? "the level it had last time" : first.why, floor, picked: pick, went: went.slice() }), end() { fns.clear(); },
    };
}
