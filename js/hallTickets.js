/* Paper tickets that feed out of a cabinet, one for every XP a game earned. makeTickets(T, o) -> { print(stop, n), step(dt), clear(),
   fed (how many are out, may be a fraction), busy, stop (the stop they came out of), end() }. o: { scene, mats, C, calm, on: { tick(i, n), done(n) } }.
   One long strip, one draw: its soft shadow, its shine in the floor, then the paper itself. Its shape is worked out again only while it feeds. */
import * as G from "./shape3d.js?v=2";
import { SLOT } from "./hallCabs.js?v=1";
import { facing } from "./hallStops.js?v=1";
const { D2R, TAU, smooth, clamp, mixN } = G;

/* One ticket is W wide and LEN long, bent in CUT places. FLAT: up to this many lie
   on the floor in one piece, more than that fold into a pile. MOST: more than this and the rest is not drawn. */
const W = Math.min(12.6, SLOT.w - 2), LEN = 5.5, CUT = 5, DS = LEN / CUT, MOST = 60, FLAT = 19, SH = 100;
const Y0 = 1.15, THICK = 0.44, OUT = -7 * D2R, STEEP = -73 * D2R, ROUND = 10.5;   // OUT..STEEP: how it leaves the slot and hangs. ROUND: the bend onto the floor

export function makeTickets(T, o) {
    const { scene, calm, on } = o, NV = SH * 4 + 16 + (MOST * CUT + 2) * 4, NI = ((SH - 1) * 3 + 9 + MOST * CUT * 2) * 6;
    const at = (n) => { const a = new T.BufferAttribute(new Float32Array(NV * n), n); a.usage = 35048; return a; }, pos = at(3), nor = at(3), uv = at(2), col = at(4), idx = new T.BufferAttribute(new Uint16Array(NI), 1), g = new T.BufferGeometry();
    g.setAttribute("position", pos); g.setAttribute("normal", nor); g.setAttribute("uv", uv); g.setAttribute("color", col); g.setIndex(idx);

    /* ---------- the picture: one ticket, front on the left and back on the right; it repeats along the strip ---------- */
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 256; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; tex.wrapT = 1000; let inked = "";
    function ink(c) { if (inked === c) return; inked = c; draw(cv.getContext("2d"), c); tex.needsUpdate = true; } ink("#F2B33D");

    /* ---------- the paper: lit like everything else, a different picture on its back, its shine laid flat on the floor ---------- */
    const shine = { value: 0 }, m = new T.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.82, metalness: 0, transparent: true, side: T.DoubleSide }); m.forceSinglePass = true;
    m.onBeforeCompile = (s) => {
        s.uniforms.shine = shine;
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float shine;").replace("#include <begin_vertex>", "#include <begin_vertex>\nif(transformed.y<0.){vec3 e=cameraPosition,q=e+(transformed-e)*((e.y-.74)/(e.y-transformed.y));float f=1.-normalize(e-q).y;vColor.a*=shine*mix(.06,.4,f*f);transformed=q;}");
        s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "vec4 pic=texture2D(map,vec2(gl_FrontFacing?.002+vMapUv.x*.496:.998-vMapUv.x*.496,vMapUv.y));if(pic.a<.3)discard;diffuseColor*=pic;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=diffuseColor.rgb*vec3(.27,.235,.19);");
    }; m.customProgramCacheKey = () => "ticket";
    const x = new T.Mesh(g, m); x.frustumCulled = false; x.receiveShadow = true; x.renderOrder = 4.5; scene.add(x); let tile;
    x.onBeforeRender = () => { if (tile === undefined) tile = scene.children.find((q) => q.isInstancedMesh && q.material.customProgramCacheKey && q.material.customProgramCacheKey() === "hall-tile") || null; shine.value = tile && tile.visible && tile.material.opacity < 1 ? 1 : 0; };
    g.setDrawRange(0, 3); x.onAfterRender = () => { if (!n) x.visible = false; };   // drawn once with nothing on it, so the first ticket never waits for the graphics card

    /* ---------- where every bend of the strip is: a walk from the slot to the loose end ---------- */
    const J = MOST * CUT + 2, P = new Float32Array(J * 3), D = new Float32Array(J * 2), K = new Float32Array(J), pile = { x: 0, z: 0, a: 0, b: 1, top: 0, on: 0 }, sway = Array.from({ length: 40 }, (_, k) => [Math.sin(k * 2.4 + 0.6) * 0.55, Math.sin(k * 4.1 + 1.3) * 0.5]);
    let n = 0, f = 0, busy = false, tug = 0, gone = 0, st = null, told = 0, rate = 11, qp = 0, sp = 0, FOLD = 3 * LEN, a0 = 0, b0 = 1, live = 0, side = 1;
    /** Which way the strip heads on the floor, q along it: out and to one side (side: 1 your right, -1 your left, so it never slides behind the next machine). */
    const lane = (q) => (29 + 35 * smooth(q / 32) - 30 * smooth((q - 28) / 34)) * D2R * side;
    /** Small waves in the paper lying down: q along the floor, a from the loose end. */
    const wave = (q, a) => { const c = 0.5 - 0.5 * Math.cos((TAU * a) / 24.5 + 0.9); return (2.1 + 0.7 * Math.sin(a * 0.11)) * c * Math.sqrt(c) * smooth(q / 13) * smooth((a - 6) / 12); };
    const curl = (a) => { const k = 1 - a / (LEN * 2); return k > 0 ? 4 * k * k : 0; };
    /** Work out the strip with L of it outside the slot. */
    function solve(L) {
        const last = Math.floor(L / DS + 1e-6), all = n * CUT, g2 = Math.min(L, 42), sag = (g2 * g2) / (g2 * g2 + 70), stacked = qp ? Math.max(0, L - sp - FOLD) : 0, turns = Math.floor(stacked / (2 * FOLD)), r = stacked - turns * 2 * FOLD, u = r / (2 * FOLD), R = Math.min(r / 6.4, THICK / 2 + 3 * (1 - u * u)), press = smooth(stacked / 9), high = Y0 + (turns + u) * 2 * THICK + R * 1.4 * (1 - u), low1 = Y0 + (turns * 2 + 1) * THICK;
        let px = 0, py = SLOT.y, pz = SLOT.z - 1.2, s = 0, th = OUT, bend = 0, q = -1, ps = 0, hit = false; pile.on = press; pile.top = high;
        for (let j = all; j >= 0; j--) {
            const i = j * 3, a = j * DS; if (j > last) { const e = Math.max(-2, L - a); P[i] = 0; P[i + 1] = SLOT.y - e * Math.sin(-OUT); P[i + 2] = SLOT.z - 1.2 + e; D[j * 2] = 0; D[j * 2 + 1] = 1; K[j] = 0.3; continue; }
            const S1 = L - a, ds = S1 - s; s = S1; let nx = 0, ny = 1, lift = curl(a);
            if (!hit && q < 0) {   // in the air
                const h = py - Y0; if (!bend && h <= ROUND * (1 - Math.cos(th))) bend = h / Math.max(0.02, 1 - Math.cos(th));
                const t0 = th; th = bend ? Math.min(0, th + ds / bend) : mixN(OUT, STEEP, sag * smooth(s / 17)); ps = lane(0) * smooth((s - 5) / 30); const tm = (t0 + th) / 2, c = Math.cos(tm) * ds;
                px += Math.sin(ps) * c; pz += Math.cos(ps) * c; py = Math.max(Y0, py + Math.sin(tm) * ds); nx = -Math.sin(th); ny = Math.cos(th); if (bend && th > -0.02) { q = 0; py = Y0; }
            } else if (!hit) {   // along the floor, up onto the pile if there is one
                const up = qp ? smooth((q + ds - qp + 17) / 17) * (high - Y0) * press : 0, y = Y0 + wave(q + ds, a) * (1 - (qp ? press * smooth((q + ds - qp + 20) / 14) : 0)) + up, dy = y - py, dq = Math.sqrt(Math.max(ds * ds * 0.2, ds * ds - dy * dy));
                q += dq; ps = lane(qp ? Math.min(q, qp) : q); px += Math.sin(ps) * dq; pz += Math.cos(ps) * dq; py = y; nx = -dy / (ds || 1); ny = Math.sqrt(Math.max(0, 1 - nx * nx));
                if (qp && q >= qp) { const b = q - qp; pile.a = Math.sin(ps); pile.b = Math.cos(ps); pile.x = px - pile.a * b; pile.z = pz - pile.b * b; sp = s - b; if (stacked > 0) hit = true; }
            }
            let ox = px, oy = py, oz = pz, sh = 1, dx = Math.cos(ps), dz = -Math.sin(ps);
            if (hit) {   // folded into the pile: whole layers below, the one still being laid on top
                const top = a - FOLD * (1 + 2 * turns); let d, h, k = Math.floor(a / FOLD + 1e-4), v = a / FOLD - k;
                if (top > 1e-4) {
                    const side = Math.max(0, (r - Math.PI * R) / 2), w = top - side - Math.PI * R; if (top < side) { d = top; h = low1; } else if (w < 0) { const e = (top - side) / R; d = side + R * Math.sin(e); h = low1 + R * (1 - Math.cos(e)); } else { const e = side ? w / side : 1; d = side * (1 - e); h = mixN(low1 + 2 * R, high, smooth(e)); } sh = top < side ? 0.7 : 1;
                } else { d = k % 2 ? FOLD * v : FOLD * (1 - v); h = Y0 + k * THICK + (k ? 0 : wave(qp + d, a) * (1 - press)) + 0.5 * Math.sin(Math.PI * clamp(d / FOLD, 0, 1)) * Math.min(1, k / 4); sh = 0.62 + 0.3 * smooth((k - turns * 2 + 3) / 3); lift *= 1 - press * 0.75; }
                const A = sway[Math.min(38, k)], B = sway[Math.min(39, k + 1)], e = mixN(A[0], B[0], v) * press, w = mixN(A[1], B[1], v) * press; d += e; ox = pile.x + pile.a * d + pile.b * w; oz = pile.z + pile.b * d - pile.a * w; oy = h + lift; dx = pile.b; dz = -pile.a;
            } else { ox += Math.sin(ps) * nx * lift; oz += Math.cos(ps) * nx * lift; oy += ny * lift; }
            P[i] = ox; P[i + 1] = oy; P[i + 2] = oz; D[j * 2] = dx; D[j * 2 + 1] = dz; K[j] = sh * (0.34 + 0.66 * smooth((s - 0.6) / 6));
        }
        return q;
    }

    /** Where the pile goes and how long its folds are, so the last one lies down flat. */
    function nest() {
        const L = n * LEN; let best = 9, bq = 0, bf = 0; for (const k of [3, 2]) { FOLD = k * LEN; qp = 25; sp = 70; for (let i = 0; i < 4; i++) solve(L); const way = sp - qp; for (let q = 18; q <= 34; q += 0.5) { const u = (L - way - q - FOLD) / (2 * FOLD), e = u < 0.9 ? 9 : Math.abs(u - Math.floor(u) - 0.95) + 0.004 * Math.abs(q - 25) + (k < 3 ? 0.14 : 0); if (e < best) { best = e; bq = q; bf = k; } } }
        qp = bq || 25; FOLD = (bf || 3) * LEN; sp = 70; for (let i = 0; i < 4; i++) solve(L);
    }

    /* ---------- put it on the graphics card ---------- */
    const p = pos.array, nn = nor.array, c = col.array;
    const put = (v, X, Y, Z, r, a) => { const i = v * 3, w = v * 4; p[i] = st.x + b0 * X + a0 * Z; p[i + 1] = Y; p[i + 2] = st.z - a0 * X + b0 * Z; c[w] = c[w + 1] = c[w + 2] = r; c[w + 3] = a; };
    /** The parts that never change while one strip prints: which corners make which piece, and where each is on the picture. */
    function plan() {
        const u = uv.array, ix = idx.array, all = n * CUT + 1, B = SH * 4, C0 = B + 16, D0 = C0 + all * 2; let k = 0; const quad = (a, b, d, e) => { ix[k++] = a; ix[k++] = b; ix[k++] = d; ix[k++] = a; ix[k++] = d; ix[k++] = e; };
        for (let v = 0; v < C0; v++) { u[v * 2] = u[v * 2 + 1] = 0.5; nn[v * 3] = nn[v * 3 + 2] = 0; nn[v * 3 + 1] = 1; }
        for (let j = 0; j < SH - 1; j++) for (let e = 0; e < 3; e++) { const a = j * 4 + e; quad(a, a + 1, a + 5, a + 4); } for (let j = 0; j < 9; j++) { const a = B + (j % 3) + Math.floor(j / 3) * 4; quad(a, a + 1, a + 5, a + 4); }
        for (const [V, flip] of [[C0, 1], [D0, 0]]) for (let j = 0; j < all; j++) { const a = V + j * 2; for (const e of [0, 1]) { u[(a + e) * 2] = e; u[(a + e) * 2 + 1] = j / CUT; } if (j < all - 1) { if (flip) quad(a, a + 2, a + 3, a + 1); else quad(a, a + 1, a + 3, a + 2); } }
        live = D0 + all * 2; g.setDrawRange(0, k); idx.needsUpdate = uv.needsUpdate = true; if (uv.addUpdateRange) for (const q of [pos, nor, col]) { q.clearUpdateRanges(); q.addUpdateRange(0, live * q.itemSize); }
    }
    function lay(L) {
        if (qp) solve(L); solve(L); const all = n * CUT + 1, B = SH * 4, C0 = B + 16, D0 = C0 + all * 2, run = Math.min(all, Math.floor(L / DS + 1e-6) + 2); let row = 0;
        // the shadow: close and dark where the paper lies, wide and faint where it hangs
        const lx = 0.1, lz = -0.3, sx = b0 * lx - a0 * lz, sz = a0 * lx + b0 * lz; let X = 0, Z = 0, wx = 1, wz = 0, soft = 1;
        for (let j = run - 1; j >= 0 && row < SH - 1; j--) { if (pile.on > 0.5 && (P[j * 3] - pile.x) * pile.a + (P[j * 3 + 2] - pile.z) * pile.b > -1) break; const h = Math.max(0, P[j * 3 + 1] - Y0); X = P[j * 3] + sx * h; Z = P[j * 3 + 2] + sz * h; wx = D[j * 2]; wz = D[j * 2 + 1]; soft = 1.5 + h * 0.34; edge(row++, X, Z, wx, wz, soft, (0.62 / (1 + h * 0.13)) * (j === run - 1 ? 0 : 1)); }
        { const q = Math.min(1.6, soft); X -= wz * q; Z += wx * q; for (; row < SH; row++) edge(row, X, Z, wx, wz, soft, 0); }
        { const q = pile.on, h = pile.top - Y0, w = 1.4 + h * 0.4; for (let j = 0; j < 16; j++) { const e = j % 4, r = j >> 2, cut = e % 3 || r % 3 ? 0 : w * 0.34, d = (r === 0 ? -w + cut : r === 1 ? 0.6 : r === 2 ? FOLD - 0.4 : FOLD + w * 1.2 - cut), s = e === 0 ? -W / 2 - w + cut : e === 1 ? -W / 2 + 0.5 : e === 2 ? W / 2 - 0.5 : W / 2 + w - cut; put(B + j, pile.x + pile.a * d + pile.b * s + sx * h * 0.5, 0.6, pile.z + pile.b * d - pile.a * s + sz * h * 0.5, 0, e % 3 && r % 3 ? 0.62 * q : 0); } }
        // the paper, and the same again upside down for the shine
        let ax = 0, ay = 1, az = 0; for (let j = 0; j < all; j++) {
            const i = j * 3, u = Math.max(0, i - 3), d = Math.min((all - 1) * 3, i + 3), tx = P[u] - P[d], ty = P[u + 1] - P[d + 1], tz = P[u + 2] - P[d + 2], dx = D[j * 2], dz = D[j * 2 + 1]; let qx = ty * dz, qy = tz * dx - tx * dz, qz = -ty * dx; const l = Math.hypot(qx, qy, qz); if (l > 0.05) { ax = qx / l; ay = qy / l; az = qz / l; } const hollow = clamp((P[u] + P[d] - 2 * P[i]) * ax + (P[u + 1] + P[d + 1] - 2 * P[i + 1]) * ay + (P[u + 2] + P[d + 2] - 2 * P[i + 2]) * az, -0.2, 0.2), sh = K[j] * (1 - 1.5 * hollow) * (0.86 + 0.14 * Math.abs(ay));
            for (let q = 0; q < 4; q++) { const e = q & 1, V = q < 2 ? C0 : D0, w = (e - 0.5) * W, v = V + j * 2 + e, k = v * 3; put(v, P[i] + dx * w, q < 2 ? -P[i + 1] : P[i + 1], P[i + 2] + dz * w, sh, 1); nn[k] = b0 * ax + a0 * az; nn[k + 1] = ay; nn[k + 2] = -a0 * ax + b0 * az; }
        }
        pos.needsUpdate = nor.needsUpdate = col.needsUpdate = true;
    }
    function edge(row, X, Z, wx, wz, soft, a) { const v = row * 4; put(v, X - wx * (W / 2 + soft), 0.62, Z - wz * (W / 2 + soft), 0, 0); put(v + 1, X - wx * (W / 2 - 0.6), 0.62, Z - wz * (W / 2 - 0.6), 0, a); put(v + 2, X + wx * (W / 2 - 0.6), 0.62, Z + wz * (W / 2 - 0.6), 0, a); put(v + 3, X + wx * (W / 2 + soft), 0.62, Z + wz * (W / 2 + soft), 0, 0); }

    return {
        /** Feed n tickets out of the machine standing at a stop. */
        print(s, k) {
            n = clamp(Math.round(k) || 0, 0, MOST); if (!n) { busy = false; x.visible = false; f = 0; return; } st = s; [a0, b0] = facing(s.yaw); side = s.x * b0 > 150 ? -1 : 1; told = 0; tug = 0; gone = 0; f = 0; busy = true; rate = clamp(Math.max(11, n / 2.4), 1, n / 0.35);
            ink(s.c); plan(); qp = 0; if (n > FLAT) nest();
            m.opacity = 1; x.visible = true; if (calm) { f = n; for (let i = 0; i < 4; i++) solve(n * LEN); lay(n * LEN); } else lay(0);
        },
        step(dt) {
            if (gone) { gone = Math.max(0, gone - dt / 0.35); m.opacity = gone; if (!gone) { x.visible = false; n = 0; } return; } if (!busy) return;
            if (calm) { busy = false; on.done(n); return; }
            if (f < n) { f = Math.min(n, f + dt * rate); while (told < n && f >= told + 0.5) on.tick(++told, n); lay((f - 0.09 * Math.sin(TAU * f)) * LEN); return; }   // each ticket goes through with a small pull, like a little motor
            tug = Math.min(1, tug + dt / 0.42); lay(n * LEN - 0.62 * LEN * Math.sin(Math.PI * tug) * Math.exp(-2.4 * tug)); if (tug >= 1) { busy = false; on.done(n); }
        },
        clear() { if (!n || gone) return; busy = false; f = 0; if (calm) { x.visible = false; n = 0; } else gone = 1; },
        get fed() { return f; }, get busy() { return busy; }, get stop() { return st; }, end() { scene.remove(x); g.dispose(); m.dispose(); tex.dispose(); },
    };
}

/* ---------- our own ticket: warm paper, rings, an anchor and a stripe in the game's color ---------- */
function draw(g, c) {
    const H = 256, navy = "#0B2154", paper = "#FBF0D8", FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif'; g.clearRect(0, 0, 1024, H);
    const sheet = (X, back) => {
        g.save(); g.beginPath(); g.rect(X, 0, 512, H); g.clip(); g.fillStyle = back ? "#EFE3CB" : paper; g.fillRect(X, 0, 512, H); g.translate(X, 0);
        if (!back) {
            // the stripe down each side, with rings running out of it
            g.fillStyle = c; g.fillRect(22, 0, 56, H); g.fillRect(434, 0, 56, H); g.fillStyle = "rgba(11,33,84,.92)"; g.fillRect(78, 0, 7, H); g.fillRect(427, 0, 7, H);
            g.save(); g.beginPath(); g.rect(85, 0, 342, H); g.clip(); g.strokeStyle = c; g.globalAlpha = 0.34; g.lineWidth = 9; for (const r of [70, 98, 126, 154]) for (const q of [85, 427]) { g.beginPath(); g.arc(q, H / 2, r, 0, 7); g.stroke(); } g.restore();
            for (const q of [50, 462]) anchor(g, q, H / 2, 0.18, navy);
            g.fillStyle = navy; g.textAlign = "center"; g.textBaseline = "alphabetic"; let z = 170; do g.font = "800 " + z + "px " + FT; while (g.measureText("1 XP").width > 304 && (z -= 4) > 80); g.fillText("1 XP", 256, H / 2 + z * 0.345);
        } else { g.strokeStyle = "rgba(11,33,84,.1)"; g.lineWidth = 10; for (const r of [28, 56, 84]) { g.beginPath(); g.arc(256, H / 2, r, 0, 7); g.stroke(); } }
        // where it tears: a crease, a row of small holes, and a bite out of each side
        const a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, "rgba(90,62,24,.42)"); a.addColorStop(0.045, "rgba(90,62,24,.08)"); a.addColorStop(0.1, "rgba(90,62,24,0)"); a.addColorStop(0.9, "rgba(90,62,24,0)"); a.addColorStop(0.955, "rgba(90,62,24,.08)"); a.addColorStop(1, "rgba(90,62,24,.42)"); g.fillStyle = a; g.fillRect(0, 0, 512, H);
        g.fillStyle = "rgba(24,20,40,.78)"; for (let i = 0; i < 15; i++) for (const y of [0, H]) { g.beginPath(); g.ellipse(46 + i * 30, y, 8, 7, 0, 0, 7); g.fill(); }
        g.globalCompositeOperation = "destination-out"; for (const q of [0, 512]) for (const y of [0, H]) { g.beginPath(); g.ellipse(q, y, 22, 30, 0, 0, 7); g.fill(); } g.restore();
    };
    sheet(0, false); sheet(512, true);
}
function anchor(g, x, y, k, c) {
    g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = c; g.lineWidth = 30; g.lineCap = "round"; g.beginPath(); g.arc(0, -118, 30, 0, 7); g.moveTo(0, -84); g.lineTo(0, 120); g.moveTo(-56, -44); g.lineTo(56, -44); g.moveTo(-112, 34); g.arc(0, 20, 112, 3.0, 0.14, true); g.stroke(); g.restore();
}
