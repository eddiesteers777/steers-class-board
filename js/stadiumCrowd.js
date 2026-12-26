/* ==========================================
   AnchorBoard — stadium seats and crowd.
   Seat backs and pans are instanced. Spectators are crossed painted sprites,
   so a side stand still reads as people from the broadcast camera.
   Art is painted here on a canvas. No downloaded pictures.
========================================== */

const COLS = 8, ROWS = 4, CELL_W = 160, CELL_H = 280, PAD = 10, VARIANTS = COLS * ROWS;
const CAP = 14000, ALPHA = 0.34;
const SKIN = ["#F3D2B0", "#E4B48E", "#C68658", "#8A5536", "#F6E2CC", "#A56A42", "#6A3E28", "#D4A074"];
const HAIR = ["#1A120C", "#3B2A1A", "#6B4A28", "#C4A46A", "#2C2420", "#8A6232", "#4A3020", "#E6D3A2", "#5A4638"];
const SHIRT = ["#1B4C9E", "#F4F1E8", "#14386F", "#E2B13A", "#0C1C38", "#E7EEF6", "#2458B0", "#F7F4EC", "#C9A227", "#2C6FBF", "#173F86", "#D9D3C6", "#C4473C", "#1E4FA8", "#F0C14A", "#10284F", "#F2F0EA", "#3D7A4A"];
const PANT = ["#1A2436", "#2A3348", "#3A3228", "#1E3E7E", "#243044", "#4A4036"];
const POSE = [];
for (let i = 0; i < VARIANTS; i++) POSE.push({ stand: i % 5 === 0 || i % 7 === 0, arm: ["none", "left", "right", "both"][i % 4], hat: i % 3 === 0, scarf: i % 6 === 0 });

function hash(n) {
    let x = (n | 0) + 0x9e3779b9;
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return (x ^ (x >>> 16)) >>> 0;
}
function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * k)));
    const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * k)));
    const b = Math.max(0, Math.min(255, Math.round((n & 255) * k)));
    return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function pick(list, seed, salt) { return list[hash(seed + salt * 17) % list.length]; }
function oval(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
function limb(c, x0, y0, x1, y1, w) { c.lineCap = "round"; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

function paintOne(c, ox, oy, v, night) {
    const pose = POSE[v], seed = hash(v * 97 + 11);
    const skin = pick(SKIN, seed, 1), hair = pick(HAIR, seed, 2);
    const shirt = shade(pick(SHIRT, seed, 3), night ? 0.78 : 1);
    const pants = shade(pick(PANT, seed, 4), night ? 0.82 : 1);
    const cx = ox + CELL_W / 2, feet = oy + CELL_H - PAD - 8, stand = pose.stand;
    const hip = feet - (stand ? 78 : 42), shoulder = hip - (stand ? 64 : 56), headY = shoulder - 30, headR = 20, bodyW = stand ? 28 : 30;
    c.save();
    c.beginPath(); c.rect(ox + 3, oy + 3, CELL_W - 6, CELL_H - 6); c.clip();
    c.fillStyle = "rgba(8,14,28,0.28)"; oval(c, cx, feet - 2, 28, 7);
    c.fillStyle = pants;
    if (stand) {
        limb(c, cx - 11, hip + 6, cx - 13, feet - 10, 13); limb(c, cx + 11, hip + 6, cx + 13, feet - 10, 13);
        c.fillStyle = night ? "#1A1E28" : "#241E18"; oval(c, cx - 14, feet - 4, 11, 5.5); oval(c, cx + 14, feet - 4, 11, 5.5);
    } else {
        oval(c, cx, hip + 16, 26, 16); c.fillRect(cx - 24, hip + 8, 48, 22);
        limb(c, cx - 16, hip + 20, cx - 22, feet - 8, 12); limb(c, cx + 16, hip + 20, cx + 22, feet - 8, 12);
        c.fillStyle = night ? "#1A1E28" : "#241E18"; oval(c, cx - 23, feet - 4, 11, 5.5); oval(c, cx + 23, feet - 4, 11, 5.5);
    }
    const shirtGrad = c.createLinearGradient(cx, shoulder, cx, hip + 12);
    shirtGrad.addColorStop(0, shade(shirt, 1.12));
    shirtGrad.addColorStop(1, shade(shirt, 0.82));
    c.fillStyle = shirtGrad;
    c.beginPath();
    c.moveTo(cx - bodyW, shoulder + 10);
    c.quadraticCurveTo(cx - bodyW - 3, hip + 8, cx - bodyW + 5, hip + 14);
    c.lineTo(cx + bodyW - 5, hip + 14);
    c.quadraticCurveTo(cx + bodyW + 3, hip + 8, cx + bodyW, shoulder + 10);
    c.quadraticCurveTo(cx, shoulder - 4, cx - bodyW, shoulder + 10);
    c.fill();
    oval(c, cx, shoulder + 16, bodyW + 3, 16);
    c.fillStyle = shade(shirt, 0.7); c.fillRect(cx - 7, shoulder + 8, 14, 5);
    c.strokeStyle = shirt;
    const shL = [cx - bodyW + 2, shoulder + 18], shR = [cx + bodyW - 2, shoulder + 18], armW = 11;
    const down = hip + (stand ? 26 : 14);
    if (pose.arm === "none" || pose.arm === "right") { limb(c, shL[0], shL[1], cx - bodyW - 6, down, armW); c.fillStyle = skin; oval(c, cx - bodyW - 7, down + 3, 6.4, 6.4); }
    if (pose.arm === "none" || pose.arm === "left") { limb(c, shR[0], shR[1], cx + bodyW + 6, down, armW); c.fillStyle = skin; oval(c, cx + bodyW + 7, down + 3, 6.4, 6.4); }
    if (pose.arm === "left" || pose.arm === "both") { c.strokeStyle = shirt; limb(c, shL[0], shL[1], cx - bodyW - 10, headY - 28, armW); c.fillStyle = skin; oval(c, cx - bodyW - 11, headY - 30, 6.6, 6.6); }
    if (pose.arm === "right" || pose.arm === "both") { c.strokeStyle = shirt; limb(c, shR[0], shR[1], cx + bodyW + 10, headY - 28, armW); c.fillStyle = skin; oval(c, cx + bodyW + 11, headY - 30, 6.6, 6.6); }
    if (pose.scarf) { c.fillStyle = shade(pick(SHIRT, seed, 6), night ? 0.8 : 1); c.fillRect(cx - 16, shoulder + 2, 32, 8); c.fillRect(cx + 8, shoulder + 8, 7, 22); }
    c.fillStyle = skin; c.fillRect(cx - 6, shoulder - 4, 12, 16); oval(c, cx, headY, headR, headR + 2);
    c.fillStyle = shade(skin, 0.86); oval(c, cx, headY + 8, headR - 4, 8);
    c.fillStyle = hair; c.beginPath(); c.ellipse(cx, headY - 4, headR + 1.2, headR - 0.4, 0, Math.PI, Math.PI * 2); c.fill();
    if (hash(seed + 9) % 3 === 0) { oval(c, cx - headR + 2, headY + 4, 5, 10); oval(c, cx + headR - 2, headY + 4, 5, 10); }
    if (hash(seed + 4) % 4 === 0) { c.fillStyle = hair; oval(c, cx, headY - headR + 2, 8, 7); }
    if (pose.hat) { c.fillStyle = shade(pick(SHIRT, seed, 8), night ? 0.7 : 0.92); oval(c, cx, headY - 14, headR + 4, 9); c.fillRect(cx - headR - 7, headY - 14, (headR + 7) * 2, 6); }
    c.fillStyle = night ? "#2A221C" : "#241C18"; oval(c, cx - 6.4, headY + 1, 2.1, 2.6); oval(c, cx + 6.4, headY + 1, 2.1, 2.6);
    c.fillStyle = "rgba(255,255,255,0.35)"; oval(c, cx - 5.6, headY, 0.8, 0.8); oval(c, cx + 7.2, headY, 0.8, 0.8);
    c.restore();
}

function paintAtlas(night) {
    const canvas = document.createElement("canvas");
    canvas.width = COLS * CELL_W; canvas.height = ROWS * CELL_H;
    const c = canvas.getContext("2d");
    c.clearRect(0, 0, canvas.width, canvas.height);
    for (let v = 0; v < VARIANTS; v++) paintOne(c, (v % COLS) * CELL_W, ((v / COLS) | 0) * CELL_H, v, night);
    return canvas;
}

function evenSample(seats, cap) {
    if (seats.length <= cap) return seats;
    const out = new Array(cap), n = seats.length;
    for (let i = 0; i < cap; i++) out[i] = seats[Math.min(n - 1, Math.floor(((i + 0.5) * n) / cap))];
    return out;
}

function place(mesh, list) {
    const m = new Tmp.Matrix4(), turn = new Tmp.Matrix4(), move = new Tmp.Matrix4(), scale = new Tmp.Vector3();
    list.forEach((seat, i) => {
        const tall = 0.92 + (hash(seat.seed || i) % 9) * 0.016;
        const wide = 0.94 + (hash((seat.seed || i) + 5) % 5) * 0.02;
        turn.makeRotationY((((seat.yaw || 0) + ((hash((seat.seed || i) + 8) % 7) - 3) * 1.4) * Math.PI) / 180);
        move.makeTranslation(seat.x, seat.y, seat.z);
        m.multiplyMatrices(move, turn);
        m.scale(scale.set(wide, tall, wide));
        mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
}

const Tmp = {};

function boxGeo(T, w, h, d, y0) {
    const x = w / 2, z = d / 2, y1 = y0 + h;
    const p = [], n = [], c = [], idx = [];
    const face = (pts, nor, col) => {
        const b = p.length / 3;
        pts.forEach((q) => { p.push(q[0], q[1], q[2]); n.push(nor[0], nor[1], nor[2]); c.push(col, col, col); });
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    face([[-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z]], [0, 0, 1], 1);
    face([[x, y0, -z], [-x, y0, -z], [-x, y1, -z], [x, y1, -z]], [0, 0, -1], 0.72);
    face([[-x, y1, z], [x, y1, z], [x, y1, -z], [-x, y1, -z]], [0, 1, 0], 1.12);
    face([[-x, y0, -z], [x, y0, -z], [x, y0, z], [-x, y0, z]], [0, -1, 0], 0.55);
    face([[x, y0, z], [x, y0, -z], [x, y1, -z], [x, y1, z]], [1, 0, 0], 0.84);
    face([[-x, y0, -z], [-x, y0, z], [-x, y1, z], [-x, y1, -z]], [-1, 0, 0], 0.8);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(idx);
    return g;
}

/** Seat backs and pans, navy with a gold row every sixth. */
export function makeSeatMesh(T, seats) {
    Tmp.Matrix4 = T.Matrix4; Tmp.Vector3 = T.Vector3;
    const list = Array.isArray(seats) ? seats : [];
    const navy = list.filter((s) => !s.gold), gold = list.filter((s) => s.gold);
    const group = new T.Group(), geos = [], mats = [];
    const add = (bucket, hex, pan) => {
        if (!bucket.length) return;
        const geo = pan ? boxGeo(T, 38, 5, 28, 0) : boxGeo(T, 40, 34, 5.2, 2);
        const mat = new T.MeshBasicMaterial({ color: hex, vertexColors: true });
        const mesh = new T.InstancedMesh(geo, mat, bucket.length);
        place(mesh, bucket.map((s) => ({ ...s, z: s.z + (pan ? 10 : -8), y: s.y - (pan ? 6 : 2) })));
        group.add(mesh); geos.push(geo); mats.push(mat);
    };
    add(navy, "#1B3F86", false);
    add(gold, "#D4AE3A", false);
    add(navy, "#16356E", true);
    add(gold, "#B8922E", true);
    return { mesh: group, end() { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); } };
}

function crossQuad(T) {
    const hw = 26, tall = 112;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([
        -hw, 0, 0, hw, 0, 0, hw, tall, 0, -hw, tall, 0,
        0, 0, -hw, 0, 0, hw, 0, tall, hw, 0, tall, -hw,
    ], 3));
    g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    return g;
}

export function makeCrowdMesh(T, seats, night, M) {
    if (!T.InstancedMesh || !T.InstancedBufferAttribute) throw new Error("no instanced crowd");
    Tmp.Matrix4 = T.Matrix4; Tmp.Vector3 = T.Vector3;
    const filled = (Array.isArray(seats) ? seats : []).filter((s, i) => hash((s.seed || i) + 3) % 13 !== 0);
    const list = evenSample(filled, CAP);
    const tex = new T.CanvasTexture(paintAtlas(!!night));
    tex.colorSpace = T.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = T.LinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.needsUpdate = true;
    const geo = crossQuad(T);
    const atlas = new Float32Array(Math.max(1, list.length));
    const tint = new Float32Array(Math.max(1, list.length));
    for (let i = 0; i < list.length; i++) {
        atlas[i] = hash((list[i].seed || i) + 19) % VARIANTS;
        tint[i] = 0.86 + (hash((list[i].seed || i) + 27) % 9) * 0.03;
    }
    geo.setAttribute("atlas", new T.InstancedBufferAttribute(atlas, 1));
    geo.setAttribute("tint", new T.InstancedBufferAttribute(tint, 1));
    const insetU = PAD / (COLS * CELL_W), insetV = PAD / (ROWS * CELL_H);
    const mat = new T.ShaderMaterial({
        uniforms: { uMap: { value: tex }, uAlpha: { value: ALPHA }, uGrid: { value: [COLS, ROWS] }, uInset: { value: [insetU, insetV] }, uNight: { value: night ? 1 : 0 } },
        vertexShader: "attribute float atlas;attribute float tint;uniform vec2 uGrid;uniform vec2 uInset;varying vec2 vUv;varying float vTint;varying float vH;void main(){float col=mod(atlas,uGrid.x);float row=floor(atlas/uGrid.x);vec2 cell=vec2(1.0/uGrid.x,1.0/uGrid.y);vec2 uv0=vec2(col*cell.x,1.0-(row+1.0)*cell.y);vUv=uv0+uInset+uv*(cell-2.0*uInset);vTint=tint;vH=uv.y;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.0);}",
        fragmentShader: "uniform sampler2D uMap;uniform float uAlpha;uniform float uNight;varying vec2 vUv;varying float vTint;varying float vH;void main(){vec4 c=texture2D(uMap,vUv);if(c.a<uAlpha)discard;float shade=mix(0.70,1.06,vH);vec3 rgb=c.rgb*vTint*shade;if(uNight>0.5)rgb*=vec3(0.92,0.94,1.0);gl_FragColor=vec4(rgb,1.0);}",
        side: T.DoubleSide, transparent: false, depthWrite: true,
    });
    const mesh = new T.InstancedMesh(geo, mat, Math.max(1, list.length));
    if (list.length) place(mesh, list);
    else { const m = new T.Matrix4(); m.makeScale(0, 0, 0); mesh.setMatrixAt(0, m); }
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    return { mesh, end() { geo.dispose(); mat.dispose(); tex.dispose(); if (mesh.dispose) mesh.dispose(); } };
}
