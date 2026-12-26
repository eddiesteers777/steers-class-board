/* Anchor Board — one of the helpers that draw Harbor Hoops on a computer with no graphics chip to use (Dec 26 2026): js/hoopsSoft.js sends it a moment of the game, it sends back its rows of the picture. */
import { makeCore } from "./hoopsSoftCore.js?v=1";
const core = makeCore();
onmessage = (e) => { const m = e.data; if (m.set) core.set(m.set, m.q, m.steps); else if (m.body) core.body(m.body, m.B); else { const t = performance.now(); core.render(m.f, new Uint32Array(m.buf), m.w, m.h, m.y0, m.y1); postMessage({ turn: m.turn, y: m.y0, w: m.w, h: m.y1 - m.y0, buf: m.buf, ms: performance.now() - t }, [m.buf]); } };
postMessage({ ready: true });
