/* ==========================================
   Anchor Board — the Art Studio: the painting (Dec 27 2026).
   Paper at the bottom (its own sheet), up to four see-through layers, the "wet" sheet for the line being drawn,
   undo, and the fill bucket. Only the changed rectangle is redrawn each frame.
========================================== */
import { hexRgb, clamp } from "./artColor.js?v=1";
import { History, floodMask, growMask, paperHeight, tileNoise } from "./artPixels.js?v=1";
import { Stroke, canvas, glow } from "./artBrushes.js?v=1";

export const PAPERS = [["smooth", "Smooth", [253, 252, 249], 7], ["water", "Watercolor", [250, 247, 239], 24], ["canvas", "Canvas", [240, 236, 224], 34],
    ["rough", "Rough sketch", [245, 243, 236], 30], ["kraft", "Brown kraft", [190, 153, 108], 34], ["black", "Black", [22, 24, 31], 14]];
export const MAX_LAYERS = 4;
export const BLENDS = [["source-over", "Normal"], ["multiply", "Multiply"], ["screen", "Screen"]];

const heights = {}, tiles = {}, grains = {};
const height = (k) => heights[k] || (heights[k] = paperHeight(k === "black" ? "smooth" : k));
function tileCanvas(fill) {
    const c = canvas(256, 256), g = c.getContext("2d"), im = g.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) fill(im.data, i * 4, i);
    g.putImageData(im, 0, 0); return c;
}
export function paperTile(kind) {
    if (tiles[kind]) return tiles[kind];
    const p = PAPERS.find((x) => x[0] === kind) || PAPERS[0], h = height(p[0]);
    const c = tileCanvas((d, at, i) => { const lift = (h[i] - 0.5) * p[3] + (h[i] - h[(i + 257) % 65536]) * p[3] * 0.9; for (let k = 0; k < 3; k++) d[at + k] = p[2][k] + lift; d[at + 3] = 255; });
    if (kind === "kraft") { const g = c.getContext("2d"); for (let i = 0; i < 160; i++) { const x = 6 + (i * 97) % 242, y = 6 + (i * 57 + i * i) % 242, a = i * 2.4; g.strokeStyle = i % 3 ? "rgba(90,60,30,.22)" : "rgba(255,235,200,.28)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.stroke(); } }
    return (tiles[kind] = c);
}
/** What the paper rubs out of a dry line: kind "fine" (pencil), "wax" (crayon), "coarse" (chalk), "wash" (watercolor). */
export function grainTile(paper, kind) {
    const key = paper + kind; if (grains[key]) return grains[key];
    const h = height(paper), [cell, at0, soft, top, mix] = { fine: [2, 0.47, 0.22, 0.9, 0.5], wax: [3, 0.50, 0.12, 1, 0.55], coarse: [5, 0.46, 0.18, 0.96, 0.45], wash: [4, 0.4, 0.4, 0.8, 0.8] }[kind], n = tileNoise(256, cell, 97 + cell);
    return (grains[key] = tileCanvas((d, at, i) => { const v = h[i] * mix + n[i] * (1 - mix), t = clamp((v - at0) / soft, 0, 1); d[at + 3] = t * top * 255; }));
}

export class Doc {
    constructor(view, W, H) { this.view = view; this.vg = view.getContext("2d"); this.paper = "smooth"; this.trace = null; this.traceAlpha = 0.35; this.history = new History(); this.stroke = null; this.seq = 0; this.web = []; this.setSize(W, H); }
    setSize(W, H) {
        this.W = W; this.H = H; this.view.width = W; this.view.height = H;
        this.sheet = canvas(W, H); this.wet = canvas(W, H); this.fx = canvas(W, H); this.mask = canvas(W, H); this.comp = canvas(W, H); this.before = canvas(W, H);
        this.bands = null; this.layers = []; this.history.clear(); this.stroke = null; this.web = [];
        this.addLayer(); this.setPaper(this.paper);
    }
    newLayer() { const c = canvas(this.W, this.H), n = ++this.seq; return { id: n, name: "Layer " + (this.layers.length + 1), c, g: c.getContext("2d"), visible: true, opacity: 1, blend: "source-over", ver: 0 }; }
    addLayer() { if (this.layers.length >= MAX_LAYERS) return null; const l = this.newLayer(); let n = 1; while (this.layers.some((x) => x.name === "Layer " + n)) n++; l.name = "Layer " + n; this.layers.push(l); this.active = l; return l; }
    pattern(g, kind) { return g.createPattern(grainTile(this.paper, kind), "repeat"); }
    setPaper(kind) {
        this.paper = PAPERS.some((p) => p[0] === kind) ? kind : "smooth";
        const g = this.sheet.getContext("2d"); g.fillStyle = g.createPattern(paperTile(this.paper), "repeat"); g.fillRect(0, 0, this.W, this.H); this.render();
    }
    rect(box) {
        if (!box) return [0, 0, this.W, this.H];
        const x = clamp(Math.floor(box[0]) - 2, 0, this.W), y = clamp(Math.floor(box[1]) - 2, 0, this.H), x1 = clamp(Math.ceil(box[2]) + 2, 0, this.W), y1 = clamp(Math.ceil(box[3]) + 2, 0, this.H);
        return x1 > x && y1 > y ? [x, y, x1 - x, y1 - y] : null;
    }
    put(g, src, r, alpha = 1, op = "source-over") { g.globalAlpha = alpha; g.globalCompositeOperation = op; g.drawImage(src, r[0], r[1], r[2], r[3], r[0], r[1], r[2], r[3]); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
    render(box) {
        const r = this.rect(box); if (!r) return; const g = this.vg, s = this.stroke;
        this.put(g, this.sheet, r);
        if (this.trace) { g.save(); g.beginPath(); g.rect(...r); g.clip(); this.drawTrace(g); g.restore(); }
        for (const l of this.layers) {
            if (!l.visible) continue;
            if (s && s.layer === l && !s.brush.direct) {
                const c = this.comp.getContext("2d"); c.clearRect(...r); this.put(c, l.c, r); this.put(c, this.cooked(s.brush) ? this.fx : this.wet, r, s.opacity, s.brush.blend || "source-over");
                this.put(g, this.comp, r, l.opacity, l.blend);
            } else this.put(g, l.c, r, l.opacity, l.blend);
        }
    }
    drawTrace(g) {
        const im = this.trace, k = Math.min(this.W / im.width, this.H / im.height), w = im.width * k, h = im.height * k;
        g.globalAlpha = this.traceAlpha; g.drawImage(im, (this.W - w) / 2, (this.H - h) / 2, w, h); g.globalAlpha = 1;
    }

    /* ---------- one line ---------- */
    begin(brush, o) {
        const l = this.active; if (!l.visible) return null;
        const direct = !!brush.direct;
        if (direct) { const b = this.before.getContext("2d"); b.globalCompositeOperation = "copy"; b.drawImage(l.c, 0, 0); b.globalCompositeOperation = "source-over"; }
        if (brush.bands && !this.bands) this.bands = Array.from({ length: brush.bands }, () => canvas(this.W, this.H));   // made only if Neon is used
        const s = new Stroke(brush, { bands: brush.bands ? this.bands.map((c) => c.getContext("2d")) : null, g: direct ? l.g : this.wet.getContext("2d"), mask: brush.wash ? this.mask.getContext("2d") : null, source: l.c, color: o.color, size: o.size, extra: o.extra, alpha: direct ? o.opacity : 1, syms: o.syms, seed: (Math.random() * 1e9) | 0, web: this.web });
        s.layer = l; s.opacity = o.opacity; s.webAt = this.web.length;
        return (this.stroke = s);
    }
    /** Does this brush's line get worked on (grain, glow) before it is shown? */
    cooked(b) { return !!(b.grain || b.wash || b.bands); }
    /** After new points: the grain or the glow, then only the changed part of the screen. */
    frame() {
        const s = this.stroke; if (!s) return; const b = s.brush;
        if (!s.dirty) return; const r = this.rect(s.dirty); s.dirty = null; if (!r) return;
        if (b.bands) glow(this.fx.getContext("2d"), this.bands, s.extra, r); else if (b.grain || b.wash) this.grainOver(s, r);
        this.render([r[0], r[1], r[0] + r[2], r[1] + r[3]]);
    }
    grainOver(s, r) {
        const f = this.fx.getContext("2d"), b = s.brush;
        f.clearRect(...r); this.put(f, this.wet, r);
        const kind = b.wash ? "wash" : b.grain, k = b.wash ? 0.3 : b.id === "chalk" ? 0.92 : 0.25 + s.extra * 0.75;
        f.globalCompositeOperation = "destination-out"; f.globalAlpha = k; f.fillStyle = this.pattern(f, kind); f.fillRect(...r);
        f.globalAlpha = 1; f.globalCompositeOperation = "source-over";
    }
    /** Watercolor dries with a darker edge: the painted shape, minus the same shape shrunk a little. */
    rim(s, r) {
        const [x, y, w, h] = r, e = canvas(w, h), eg = e.getContext("2d"), out = canvas(w, h), og = out.getContext("2d"), d = Math.max(1.5, Math.min(5, s.size * 0.055));
        eg.drawImage(this.mask, x, y, w, h, 0, 0, w, h); eg.globalCompositeOperation = "destination-in";
        for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) eg.drawImage(this.mask, x, y, w, h, dx, dy, w, h);
        og.drawImage(this.mask, x, y, w, h, 0, 0, w, h); og.globalCompositeOperation = "destination-out"; og.drawImage(e, 0, 0);
        og.globalCompositeOperation = "source-in"; const c = hexRgb(s.color); og.fillStyle = "rgb(" + c.map((v) => v * 0.72 | 0).join(",") + ")"; og.fillRect(0, 0, w, h);
        const g = this.wet.getContext("2d"); g.globalAlpha = 0.18; g.drawImage(out, x, y); g.globalAlpha = 1;
    }
    /** Pen up: the wet line goes onto its layer, and the patch it covered is kept for Undo. */
    end() {
        const s = this.stroke; if (!s) return false;
        s.finish(); this.frame();
        const b = s.brush, r = s.box && this.rect(s.box), l = s.layer;
        if (!r) { this.stroke = null; return false; }
        if (b.wash) { this.rim(s, r); this.grainOver(s, r); }
        const saved = this.copy(b.direct ? this.before : l.c, r);
        if (!b.direct) this.put(l.g, this.cooked(b) ? this.fx : this.wet, r, s.opacity, b.blend || "source-over");
        this.keep(l, r, saved); this.stroke = null; this.wipe(r); this.render([r[0], r[1], r[0] + r[2], r[1] + r[3]]); return true;
    }
    wipe(r) { for (const c of [this.wet, this.fx, this.mask, ...(this.bands || [])]) c.getContext("2d").clearRect(...r); }
    /** Take the line back off (a second finger landed, or it is about to be redrawn as a neat shape). */
    undoLive() {
        const s = this.stroke; if (!s || !s.box) return; const r = this.rect(s.box); if (!r) return;
        if (s.brush.direct) { s.layer.g.globalCompositeOperation = "source-over"; s.layer.g.clearRect(...r); this.put(s.layer.g, this.before, r); }
        this.wipe(r); this.web.length = Math.min(this.web.length, s.webAt);
    }
    restart() { const s = this.stroke; if (!s) return; const old = s.box; this.undoLive(); s.reset(); if (old) s.dirty = old; return s; }
    cancel() { const s = this.stroke; if (!s) return; const box = s.box; this.undoLive(); this.stroke = null; if (box) this.render(box); }

    copy(src, r) { const c = canvas(r[2], r[3]); c.getContext("2d").drawImage(src, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); return c; }
    keep(layer, r, saved) {
        layer.ver++;
        const swap = () => { const now = this.copy(layer.c, r); layer.g.clearRect(...r); layer.g.drawImage(saved, r[0], r[1]); saved = now; layer.ver++; if (this.layers.includes(layer)) this.active = layer; };
        this.history.push({ px: r[2] * r[3], swap });
    }
    undo() { const s = this.history.undo(); if (s) this.render(); return !!s; }
    redo() { const s = this.history.redo(); if (s) this.render(); return !!s; }
    clearLayer(l) { const r = [0, 0, this.W, this.H], saved = this.copy(l.c, r); l.g.clearRect(...r); this.keep(l, r, saved); this.render(); }
    mergeDown(l) {
        const i = this.layers.indexOf(l); if (i < 1 || !l.visible) return false;
        const low = this.layers[i - 1], r = [0, 0, this.W, this.H]; let saved = this.copy(low.c, r), merged = true, wasVisible = low.visible;
        this.put(low.g, l.c, r, l.opacity, l.blend); low.visible = true; low.ver++; this.layers.splice(i, 1); this.active = low;
        const swap = () => {
            const now = this.copy(low.c, r); low.g.clearRect(...r); low.g.drawImage(saved, 0, 0); saved = now; low.ver++; merged = !merged;
            if (merged) { const k = this.layers.indexOf(l); if (k >= 0) this.layers.splice(k, 1); low.visible = true; this.active = low; }
            else { this.layers.splice(this.layers.indexOf(low) + 1, 0, l); low.visible = wasVisible; this.active = l; }
        };
        this.history.push({ px: this.W * this.H, swap }); this.render(); return true;
    }
    move(l, by) {
        const i = this.layers.indexOf(l), j = i + by; if (j < 0 || j >= this.layers.length) return;
        this.layers.splice(i, 1); this.layers.splice(j, 0, l); this.render();
    }

    /* ---------- fill bucket, eyedropper, the finished picture ---------- */
    reader() { if (!this.read || this.read.width !== this.W || this.read.height !== this.H) this.read = canvas(this.W, this.H); return this.read.getContext("2d", { willReadFrequently: true }); }
    fill(x, y, color, opacity, tol) {
        const l = this.active; if (!l.visible) return false;
        const g = this.reader(), W = this.W, H = this.H, all = [0, 0, W, H];
        g.clearRect(...all); for (const q of this.layers) if (q.visible) this.put(g, q.c, all, q.opacity, q.blend);
        const hit = floodMask(g.getImageData(0, 0, W, H).data, W, H, x, y, tol); if (!hit) return false;
        const mask = growMask(hit.mask, W, H), [x0, y0, x1, y1] = hit.box, r = this.rect([x0, y0, x1 + 1, y1 + 1]), rgb = hexRgb(color), im = g.createImageData(r[2], r[3]);
        for (let j = 0; j < r[3]; j++) for (let i = 0; i < r[2]; i++) if (mask[(j + r[1]) * W + i + r[0]]) { const at = (j * r[2] + i) * 4; im.data[at] = rgb[0]; im.data[at + 1] = rgb[1]; im.data[at + 2] = rgb[2]; im.data[at + 3] = 255; }
        const patch = canvas(r[2], r[3]); patch.getContext("2d").putImageData(im, 0, 0);
        const saved = this.copy(l.c, r); l.g.globalAlpha = opacity; l.g.drawImage(patch, r[0], r[1]); l.g.globalAlpha = 1;
        this.keep(l, r, saved); this.render(); return true;
    }
    pick(x, y) {
        const c = this.dot || (this.dot = canvas(1, 1)), g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(this.view, clamp(Math.floor(x), 0, this.W - 1), clamp(Math.floor(y), 0, this.H - 1), 1, 1, 0, 0, 1, 1);
        const d = g.getImageData(0, 0, 1, 1).data; return "#" + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join("");
    }
    /** The picture on its paper, as big as width (the tracing picture only when asked). */
    picture(width = this.W, withTrace = false) {
        const k = width / this.W, c = canvas(width, Math.round(this.H * k)), g = c.getContext("2d");
        g.scale(k, k); g.drawImage(this.sheet, 0, 0); if (withTrace && this.trace) this.drawTrace(g);
        for (const l of this.layers) if (l.visible) { g.globalAlpha = l.opacity; g.globalCompositeOperation = l.blend; g.drawImage(l.c, 0, 0); }
        return c;
    }
}
