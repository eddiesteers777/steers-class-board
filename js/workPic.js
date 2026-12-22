/* ==========================================
   Anchor Board — a picture of finished pad work (the ink of one problem, cropped, on its paper).
   Moved out of js/assignPage.js on Dec 22 so a student's corrections (js/do.js) can show the work she did on the test.
   ops: decoded work (js/padWork.js decode).
========================================== */
import * as W from "./padWork.js?v=5";
import { drawPaper } from "./padPaper.js?v=1";
import { drawInk } from "./inkSmooth.js?v=1";

/** The final pad on white, cropped to the ink (erasing applied), at most 1000 px wide. Null when there is no ink. */
export function workCanvas(ops) {
    const ss = W.strokesAt(ops), pts = ss.filter((s2) => !s2.e).flatMap((s2) => s2.p);
    if (!pts.length) return null;
    const pad = 24, x0 = Math.max(0, Math.min(...pts.map((p) => p[0])) - pad), y0 = Math.max(0, Math.min(...pts.map((p) => p[1])) - pad);
    const w = Math.max(200, Math.max(...pts.map((p) => p[0])) + pad - x0), h = Math.min(2400, Math.max(120, Math.max(...pts.map((p) => p[1])) + pad - y0));
    const ink = document.createElement("canvas"); ink.width = w; ink.height = h; const g = ink.getContext("2d"); g.lineCap = g.lineJoin = "round"; g.translate(-x0, -y0);
    ss.forEach((s2) => { g.globalCompositeOperation = s2.e ? "destination-out" : "source-over"; g.globalAlpha = s2.h ? 0.35 : 1; drawInk(g, { pts: s2.p, w: s2.w, kind: s2.e ? "eraser" : s2.h ? "hi" : "pen", color: s2.c }); });
    const k = Math.min(1, 1000 / w), out = document.createElement("canvas"); out.width = Math.round(w * k); out.height = Math.round(h * k);
    const o = out.getContext("2d"); o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height);
    const pk = W.paperAt(ops); if (pk !== "grid") { o.save(); o.scale(k, k); o.translate(-x0, -y0); drawPaper(o, pk, 2000, 2400, true); o.restore(); }   // Dec 16: the paper the student picked
    o.drawImage(ink, 0, 0, out.width, out.height);
    return out;
}
