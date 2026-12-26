/* ==========================================
   AnchorBoard — stadium seats and crowd.
   Seat backs are one instanced draw. Spectators are crossed painted sprites,
   so a side stand still reads as people from the broadcast camera.
   Art is painted here on a canvas. No downloaded pictures.
========================================== */

const COLS = 4, ROWS = 4, CELL_W = 128, CELL_H = 216, PAD = 8, VARIANTS = COLS * ROWS;
const CAP = 14000, ALPHA = 0.42;
const SKIN = ["#F6DCC0", "#E8C09A", "#C9926A", "#8D5A3C", "#F3E0CC", "#A86B45", "#6E432C", "#D7A57A"];
const HAIR = ["#1A120C", "#3B2A1A", "#6B4A28", "#C4A46A", "#2C2420", "#8A6232", "#4A3020", "#D8C48A"];
const SHIRT = ["#1E4FA8", "#F7F4EC", "#173F86", "#F2B33D", "#0B1C3A", "#E8F0FA", "#1E4FA8", "#F4F1E8", "#C9A227", "#2F7AD6", "#173F86", "#F7F4EC", "#D44538", "#1E4FA8", "#F2B33D", "#0E2756"];
const PANT = ["#1A2436", "#2A3348", "#3A3228", "#1E3E7E", "#243044"];
const POSE = [
    { stand: false, arm: "none", hat: false }, { stand: false, arm: "left", hat: false },
    { stand: false, arm: "right", hat: true }, { stand: false, arm: "both", hat: false },
    { stand: true, arm: "none", hat: false }, { stand: true, arm: "left", hat: false },
    { stand: true, arm: "right", hat: true }, { stand: true, arm: "both", hat: false },
    { stand: false, arm: "none", hat: true }, { stand: false, arm: "right", hat: false },
    { stand: true, arm: "none", hat: true }, { stand: false, arm: "left", hat: true },
    { stand: true, arm: "both", hat: true }, { stand: false, arm: "both", hat: true },
    { stand: true, arm: "left", hat: true }, { stand: true, arm: "right", hat: false },
];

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
    const shirt = shade(pick(SHIRT, seed, 3), night ? 0.72 : 1);
    const pants = shade(pick(PANT, seed, 4), night ? 0.8 : 1);
    const cx = ox + CELL_W / 2, feet = oy + CELL_H - PAD - 6, stand = pose.stand;
    const hip = feet - (stand ? 58 : 32), shoulder = hip - (stand ? 50 : 44), headY = shoulder - 24, headR = 16.5, bodyW = stand ? 24 : 26;
    c.save();
    c.beginPath(); c.rect(ox + 2, oy + 2, CELL_W - 4, CELL_H - 4); c.clip();
    c.fillStyle = pants;
    if (stand) {
        limb(c, cx - 9, hip + 4, cx - 11, feet - 7, 10); limb(c, cx + 9, hip + 4, cx + 11, feet - 7, 10);
        c.fillStyle = night ? "#1A1E28" : "#2A241C"; oval(c, cx - 12, feet - 3, 9, 4.5); oval(c, cx + 12, feet - 3, 9, 4.5);
    } else {
        oval(c, cx, hip + 12, 22, 13); c.fillRect(cx - 20, hip + 6, 40, 18);
        limb(c, cx - 13, hip + 16, cx - 18, feet - 6, 9); limb(c, cx + 13, hip + 16, cx + 18, feet - 6, 9);
        c.fillStyle = night ? "#1A1E28" : "#2A241C"; oval(c, cx - 19, feet - 3, 9, 4.5); oval(c, cx + 19, feet - 3, 9, 4.5);
    }
    c.fillStyle = shirt;
    c.beginPath();
    c.moveTo(cx - bodyW, shoulder + 8);
    c.quadraticCurveTo(cx - bodyW - 2, hip + 6, cx - bodyW + 4, hip + 10);
    c.lineTo(cx + bodyW - 4, hip + 10);
    c.quadraticCurveTo(cx + bodyW + 2, hip + 6, cx + bodyW, shoulder + 8);
    c.quadraticCurveTo(cx, shoulder - 2, cx - bodyW, shoulder + 8);
    c.fill();
    oval(c, cx, shoulder + 12, bodyW + 2, 13);
    c.strokeStyle = shirt;
    const shL = [cx - bodyW + 2, shoulder + 14], shR = [cx + bodyW - 2, shoulder + 14], armW = 9;
    const down = hip + (stand ? 20 : 10);
    if (pose.arm === "none" || pose.arm === "right") { limb(c, shL[0], shL[1], cx - bodyW - 5, down, armW); c.fillStyle = skin; oval(c, cx - bodyW - 6, down + 2, 5.4, 5.4); }
    if (pose.arm === "none" || pose.arm === "left") { limb(c, shR[0], shR[1], cx + bodyW + 5, down, armW); c.fillStyle = skin; oval(c, cx + bodyW + 6, down + 2, 5.4, 5.4); }
    if (pose.arm === "left" || pose.arm === "both") { c.strokeStyle = shirt; limb(c, shL[0], shL[1], cx - bodyW - 8, headY - 22, armW); c.fillStyle = skin; oval(c, cx - bodyW - 9, headY - 24, 5.6, 5.6); }
    if (pose.arm === "right" || pose.arm === "both") { c.strokeStyle = shirt; limb(c, shR[0], shR[1], cx + bodyW + 8, headY - 22, armW); c.fillStyle = skin; oval(c, cx + bodyW + 9, headY - 24, 5.6, 5.6); }
    c.fillStyle = skin; c.fillRect(cx - 5, shoulder - 2, 10, 14); oval(c, cx, headY, headR, headR + 1.6);
    c.fillStyle = hair; c.beginPath(); c.ellipse(cx, headY - 3, headR + 0.8, headR - 0.6, 0, Math.PI, Math.PI * 2); c.fill();
    if (hash(seed + 9) % 3 === 0) { oval(c, cx - headR + 2, headY + 3, 4.2, 8); oval(c, cx + headR - 2, headY + 3, 4.2, 8); }
    if (pose.hat) { c.fillStyle = shade(pick(SHIRT, seed, 8), night ? 0.68 : 0.9); oval(c, cx, headY - 11, headR + 3, 7.5); c.fillRect(cx - headR - 5, headY - 11, (headR + 5) * 2, 5); }
    c.fillStyle = night ? "#2A221C" : "#2C211C"; oval(c, cx - 5.2, headY + 1, 1.7, 2.1); oval(c, cx + 5.2, headY + 1, 1.7, 2.1);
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
        const tall = 0.94 + (hash(seat.seed || i) % 7) * 0.018;
        turn.makeRotationY(((seat.yaw || 0) * Math.PI) / 180);
        move.makeTranslation(seat.x, seat.y, seat.z);
        m.multiplyMatrices(move, turn);
        m.scale(scale.set(1, tall, 1));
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
    face([[-x, y1, z], [x, y1, z], [x, y1, -z], [-x, y1, -z]], [0, 1, 0], 1.08);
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

/** Individual seat backs, navy with a gold row every sixth. */
export function makeSeatMesh(T, seats) {
    Tmp.Matrix4 = T.Matrix4; Tmp.Vector3 = T.Vector3;
    const list = Array.isArray(seats) ? seats : [];
    const navy = list.filter((s) => !s.gold), gold = list.filter((s) => s.gold);
    const group = new T.Group(), geos = [], mats = [];
    const add = (bucket, hex) => {
        if (!bucket.length) return;
        const geo = boxGeo(T, 40, 30, 5.4, 1);
        const mat = new T.MeshBasicMaterial({ color: hex, vertexColors: true });
        const mesh = new T.InstancedMesh(geo, mat, bucket.length);
        place(mesh, bucket.map((s) => ({ ...s, z: s.z - 8, y: s.y - 2 })));
        group.add(mesh); geos.push(geo); mats.push(mat);
    };
    add(navy, "#1B3F86");
    add(gold, "#D4AE3A");
    return { mesh: group, end() { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); } };
}

function crossQuad(T) {
    const hw = 20, tall = 86;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([
        -hw, 0, 0, hw, 0, 0, hw, tall, 0, -hw, tall, 0,
        0, 0, -hw, 0, 0, hw, 0, tall, hw, 0, tall, -hw,
    ], 3));
    g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    return g;
}

export function makeCrowdMesh(T, seats, night) {
    if (!T.InstancedMesh || !T.InstancedBufferAttribute) throw new Error("no instanced crowd");
    Tmp.Matrix4 = T.Matrix4; Tmp.Vector3 = T.Vector3;
    const filled = (Array.isArray(seats) ? seats : []).filter((s, i) => hash((s.seed || i) + 3) % 11 !== 0);
    const list = evenSample(filled, CAP);
    const tex = new T.CanvasTexture(paintAtlas(!!night));
    tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter; tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
    const geo = crossQuad(T);
    const atlas = new Float32Array(Math.max(1, list.length));
    for (let i = 0; i < list.length; i++) atlas[i] = hash((list[i].seed || i) + 19) % VARIANTS;
    geo.setAttribute("atlas", new T.InstancedBufferAttribute(atlas, 1));
    const insetU = PAD / (COLS * CELL_W), insetV = PAD / (ROWS * CELL_H);
    const mat = new T.ShaderMaterial({
        uniforms: { uMap: { value: tex }, uAlpha: { value: ALPHA }, uGrid: { value: [COLS, ROWS] }, uInset: { value: [insetU, insetV] } },
        vertexShader: "attribute float atlas;uniform vec2 uGrid;uniform vec2 uInset;varying vec2 vUv;void main(){float col=mod(atlas,uGrid.x);float row=floor(atlas/uGrid.x);vec2 cell=vec2(1.0/uGrid.x,1.0/uGrid.y);vec2 uv0=vec2(col*cell.x,1.0-(row+1.0)*cell.y);vUv=uv0+uInset+uv*(cell-2.0*uInset);gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.0);}",
        fragmentShader: "uniform sampler2D uMap;uniform float uAlpha;varying vec2 vUv;void main(){vec4 c=texture2D(uMap,vUv);if(c.a<uAlpha)discard;gl_FragColor=c;}",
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
