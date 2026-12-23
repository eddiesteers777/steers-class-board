/* Anchor Board — My Path with a made-up student (Dec 22 2026): the Student hub's sample page (hub.html?demo) and tools/path. Nothing here is real. */
import { codesOf, kidLine } from "./pathReady.js?v=1";
/** One sample student's answer from the server: { me, t, lamps }. how: 0 (brand new) to 1 (far along). today: an ISO day. */
export function samplePath(cls, how = 0.5, today = new Date().toISOString().slice(0, 10)) {
    const codes = codesOf(cls), n = codes.length, rnd = (i) => { const q = Math.sin((i + 1) * 12.9898) * 43758.5453; return q - Math.floor(q); }, reach = Math.round(n * (0.35 + 0.45 * how)), day = (back) => new Date(Date.parse(today + "T12:00:00Z") - back * 864e5).toISOString().slice(0, 10);
    // the order a class goes in isn't the order of the numbers: take them by section, a few from each
    const order = codes.map((c, i) => [c, i, (i * 7) % n]).sort((a, b) => a[2] - b[2]).map((x) => x[1]), taught = codes.map(() => 0); order.slice(0, reach).forEach((i) => { taught[i] = 1; });
    const at = (k) => codes.map((_, i) => { if (!taught[i] || rnd(i) > 0.35 + k) return 0; const x = rnd(i + 50) * 0.75 + how * 0.35 + k * 0.45 - 0.35; return x > 0.62 ? 3 : x > 0.3 ? 2 : 1; }).join("");
    const snaps = how <= 0 ? [] : [[70, 0.1], [49, 0.3], [28, 0.45], [14, 0.6], [2, 0.8]].map(([b, k]) => ({ d: day(b), s: at(k) })), last = snaps[snaps.length - 1];
    if (last) { const i = last.s.indexOf("3"); if (i >= 0) snaps.push({ d: day(0), s: last.s.slice(0, i) + "2" + last.s.slice(i + 1) }); }
    const me = kidLine(snaps), lamps = {}; if (me) codes.forEach((c, i) => { const l = Math.floor(rnd(i + 9) * 3.4 * how * (taught[i] ? 1 : 0.3)); if (l > 0) lamps[c] = Math.min(3, l); });
    return { me, t: taught.join(""), lamps };
}
