/* ==========================================
   AnchorBoard — stadium seats and crowd.
   Seat backs and pans are instanced. Spectators are crossed painted sprites
   plus a small top-down head-and-shoulder card, so match cameras read people
   and the overhead bowl reads as a filled crowd. Art is painted here on a canvas.
========================================== */

const COLS = 8, FIG_ROWS = 4, ROWS = 5, CELL_W = 176, CELL_H = 304, PAD = 8;
const VARIANTS = COLS * FIG_ROWS, TOP_VARIANTS = COLS;
const CAP = 14000, ALPHA = 0.32;
const SPRITE_W = 72, SPRITE_H = 164, SPRITE_D = 34;
const TOP_W = 56, TOP_D = 50, TOP_Y = 92;

const SKIN = ["#F3D2B0", "#E4B48E", "#C68658", "#8A5536", "#F6E2CC", "#A56A42", "#6A3E28", "#D4A074"];
const HAIR = ["#1A120C", "#3B2A1A", "#6B4A28", "#C4A46A", "#2C2420", "#8A6232", "#4A3020", "#E6D3A2", "#5A4638"];
const NAVY = ["#081B45", "#173F86", "#1B4C9E", "#0C224F", "#14386F", "#1B4C9E"];
const CREAM = ["#F4F1E8", "#F7F4EC", "#E7EEF6", "#EFE6D2"];
const GOLD = ["#F2B33D", "#E2B13A", "#C9A227"];
const OTHER = ["#8C3A3A", "#2F5A40", "#6A3A58"];
const PANT = ["#1A2436", "#121A2C", "#243044", "#1E3E7E", "#2A241C"];
const HAT = ["#081B45", "#173F86", "#F2B33D", "#F4F1E8", "#1B4C9E"];
const OUTLINE = "#10203C";

const POSE = [];
for (let i = 0; i < VARIANTS; i++) {
    POSE.push({
        stand: i % 11 === 0,
        arm: ["none", "none", "left", "right", "none", "both", "none", "left"][i % 8],
        hat: i % 5 === 0 || i % 7 === 2,
        scarf: i % 6 === 1,
        longHair: i % 3 === 1,
    });
}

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
function pickShirt(seed, night) {
    const t = hash(seed + 51) % 100;
    let hex;
    if (t < 52) hex = pick(NAVY, seed, 3);
    else if (t < 76) hex = pick(CREAM, seed, 3);
    else if (t < 92) hex = pick(GOLD, seed, 3);
    else hex = pick(OTHER, seed, 3);
    if (!night) return hex;
    if (t < 52) return shade(hex, 0.92);
    if (t < 76) return shade(hex, 0.86);
    if (t < 92) return shade(hex, 0.88);
    return shade(hex, 0.86);
}
function oval(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
function limb(c, x0, y0, x1, y1, w) { c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

function paintFigure(c, ox, oy, v, night, grow) {
    const pose = POSE[v], seed = hash(v * 97 + 11);
    const skin = pick(SKIN, seed, 1);
    const hair = pick(HAIR, seed, 2);
    const shirt = pickShirt(seed, night);
    const pants = pick(PANT, seed, 4);
    const hat = pick(HAT, seed, 8);
    const scarf = hash(seed + 6) % 2 ? "#F2B33D" : "#F4F1E8";
    const ink = night ? "#163056" : OUTLINE;
    const g = grow ? 3 : 0;
    const cx = ox + CELL_W / 2, feet = oy + CELL_H - PAD - 6, stand = pose.stand;
    const hip = feet - (stand ? 86 : 50);
    const shoulder = hip - (stand ? 70 : 62);
    const headR = 26 + g;
    const headY = shoulder - 34;
    const bodyW = (stand ? 32 : 36) + g;
    const armW = 13 + g;

    c.save();
    c.beginPath(); c.rect(ox + 2, oy + 2, CELL_W - 4, CELL_H - 4); c.clip();

    if (!grow) {
        c.fillStyle = "rgba(8,14,28,0.22)";
        oval(c, cx, feet - 2, 30, 7);
    }

    c.fillStyle = grow ? ink : pants;
    c.strokeStyle = grow ? ink : pants;
    if (stand) {
        limb(c, cx - 12, hip + 6, cx - 14, feet - 10, 14 + g);
        limb(c, cx + 12, hip + 6, cx + 14, feet - 10, 14 + g);
        oval(c, cx - 15, feet - 4, 12 + g, 6 + g);
        oval(c, cx + 15, feet - 4, 12 + g, 6 + g);
    } else {
        oval(c, cx, hip + 16, 28 + g, 16 + g);
        c.fillRect(cx - 26 - g, hip + 8, 52 + g * 2, 22 + g);
        limb(c, cx - 17, hip + 20, cx - 24, feet - 8, 13 + g);
        limb(c, cx + 17, hip + 20, cx + 24, feet - 8, 13 + g);
        oval(c, cx - 25, feet - 4, 12 + g, 6 + g);
        oval(c, cx + 25, feet - 4, 12 + g, 6 + g);
    }

    c.fillStyle = grow ? ink : shirt;
    c.strokeStyle = grow ? ink : shirt;
    c.beginPath();
    c.moveTo(cx - bodyW, shoulder + 12);
    c.quadraticCurveTo(cx - bodyW - 4, hip + 8, cx - bodyW + 6, hip + 16);
    c.lineTo(cx + bodyW - 6, hip + 16);
    c.quadraticCurveTo(cx + bodyW + 4, hip + 8, cx + bodyW, shoulder + 12);
    c.quadraticCurveTo(cx, shoulder - 6, cx - bodyW, shoulder + 12);
    c.fill();
    oval(c, cx - bodyW + 4, shoulder + 16, 12, 10);
    oval(c, cx + bodyW - 4, shoulder + 16, 12, 10);
    oval(c, cx, shoulder + 18, bodyW + 2, 16);
    if (!grow) {
        c.fillStyle = shade(shirt, 0.72);
        c.fillRect(cx - 9, shoulder + 8, 18, 7);
        c.fillStyle = shade(shirt, 1.08);
        c.fillRect(cx - bodyW + 6, shoulder + 22, bodyW * 2 - 12, 5);
    }

    const shL = [cx - bodyW + 2, shoulder + 20], shR = [cx + bodyW - 2, shoulder + 20];
    const down = hip + (stand ? 28 : 16);
    if (pose.arm === "none" || pose.arm === "right") {
        c.strokeStyle = grow ? ink : shirt;
        limb(c, shL[0], shL[1], cx - bodyW - 8, down, armW);
        c.fillStyle = grow ? ink : skin; oval(c, cx - bodyW - 9, down + 4, 7 + g, 7 + g);
    }
    if (pose.arm === "none" || pose.arm === "left") {
        c.strokeStyle = grow ? ink : shirt;
        limb(c, shR[0], shR[1], cx + bodyW + 8, down, armW);
        c.fillStyle = grow ? ink : skin; oval(c, cx + bodyW + 9, down + 4, 7 + g, 7 + g);
    }
    if (pose.arm === "left" || pose.arm === "both") {
        c.strokeStyle = grow ? ink : shirt;
        limb(c, shL[0], shL[1], cx - bodyW - 12, headY - 30, armW);
        c.fillStyle = grow ? ink : skin; oval(c, cx - bodyW - 13, headY - 32, 7 + g, 7 + g);
    }
    if (pose.arm === "right" || pose.arm === "both") {
        c.strokeStyle = grow ? ink : shirt;
        limb(c, shR[0], shR[1], cx + bodyW + 12, headY - 30, armW);
        c.fillStyle = grow ? ink : skin; oval(c, cx + bodyW + 13, headY - 32, 7 + g, 7 + g);
    }

    if (!grow && pose.scarf) {
        c.fillStyle = scarf; c.fillRect(cx - 18, shoulder + 4, 36, 9); c.fillRect(cx + 10, shoulder + 10, 8, 24);
    }

    c.fillStyle = grow ? ink : skin;
    c.fillRect(cx - 8, shoulder - 2, 16, 18);
    oval(c, cx, headY, headR, headR + 3);
    if (!grow) {
        c.fillStyle = shade(skin, 0.86);
        oval(c, cx, headY + 11, headR - 6, 8);
        c.fillStyle = shade(skin, 0.78);
        oval(c, cx - headR + 3, headY + 4, 4.2, 6.5);
        oval(c, cx + headR - 3, headY + 4, 4.2, 6.5);
    }
    c.fillStyle = grow ? ink : hair;
    c.beginPath(); c.ellipse(cx, headY - 8, headR + 1.2, headR - 3, 0, Math.PI * 1.02, Math.PI * 1.98); c.fill();
    c.fillRect(cx - headR + 1, headY - 10, (headR - 1) * 2, 8);
    if (pose.longHair) {
        oval(c, cx - headR + 1, headY + 8, 6.5 + g, 14 + g);
        oval(c, cx + headR - 1, headY + 8, 6.5 + g, 14 + g);
    }
    if (hash(seed + 4) % 4 === 0) oval(c, cx, headY - headR + 3, 9 + g, 7 + g);
    if (pose.hat) {
        c.fillStyle = grow ? ink : hat;
        oval(c, cx, headY - 16, headR + 5, 10);
        c.fillRect(cx - headR - 8, headY - 16, (headR + 8) * 2, 7);
        if (!grow) {
            c.fillStyle = shade(hat, 0.78);
            c.fillRect(cx - headR - 8, headY - 11, (headR + 8) * 2, 3);
        }
    }
    if (!grow) {
        const eye = night ? "#1A1410" : "#241C18";
        c.fillStyle = "#F7F1E6";
        oval(c, cx - 8.2, headY + 1.5, 4.4, 4.8);
        oval(c, cx + 8.2, headY + 1.5, 4.4, 4.8);
        c.fillStyle = eye;
        oval(c, cx - 8.0, headY + 1.8, 2.7, 3.2);
        oval(c, cx + 8.4, headY + 1.8, 2.7, 3.2);
        c.fillStyle = "rgba(255,255,255,0.8)";
        oval(c, cx - 7.0, headY + 0.6, 1.2, 1.2);
        oval(c, cx + 9.4, headY + 0.6, 1.2, 1.2);
        c.fillStyle = shade(skin, 0.7);
        oval(c, cx, headY + 8.5, 2.2, 2.6);
        c.fillStyle = shade(skin, 0.55);
        oval(c, cx, headY + 14, 5.2, 1.7);
    }
    c.restore();
}

function pickTopShirt(seed, night) {
    const t = hash(seed + 51) % 100;
    if (t < 52) return night ? "#1B4C9E" : "#2458B0";
    if (t < 76) return night ? "#E4DCC8" : "#F4F1E8";
    if (t < 92) return night ? "#E2B13A" : "#F2B33D";
    return night ? shade(pick(OTHER, seed, 3), 0.92) : pick(OTHER, seed, 3);
}
function cardOval(c, ox, oy, u, v, rw, rd) {
    oval(c, ox + u * CELL_W, oy + v * CELL_H, rw * (CELL_W / TOP_W), rd * (CELL_H / TOP_D));
}
function paintTop(c, ox, oy, v, night) {
    const seed = hash(v * 61 + 19);
    const skin = pick(SKIN, seed, 1);
    const hair = pick(HAIR, seed, 2);
    const shirt = pickTopShirt(seed + 4, night);
    const hat = pick(HAT, seed, 8);
    const ink = night ? "#0C1C38" : OUTLINE;
    c.save();
    c.beginPath(); c.rect(ox + 2, oy + 2, CELL_W - 4, CELL_H - 4); c.clip();
    // Atlas cell is tall; the world card is nearly square. Paint in card space
    // so the overhead quad reads as a small head and shoulders.
    c.fillStyle = ink;
    cardOval(c, ox, oy, 0.5, 0.64, 25, 20);
    cardOval(c, ox, oy, 0.5, 0.34, 15, 14);
    c.fillStyle = shirt;
    cardOval(c, ox, oy, 0.5, 0.66, 22, 17);
    c.fillStyle = shade(shirt, 0.8);
    cardOval(c, ox, oy, 0.5, 0.72, 13, 10);
    c.fillStyle = skin;
    cardOval(c, ox, oy, 0.5, 0.38, 12, 11.5);
    c.fillStyle = hair;
    c.beginPath();
    c.ellipse(ox + 0.5 * CELL_W, oy + 0.28 * CELL_H, 13.2 * (CELL_W / TOP_W), 9.2 * (CELL_H / TOP_D), 0, Math.PI, Math.PI * 2);
    c.fill();
    if (hash(seed + 4) % 3 === 1) {
        cardOval(c, ox, oy, 0.27, 0.40, 2.8, 5.4);
        cardOval(c, ox, oy, 0.73, 0.40, 2.8, 5.4);
    }
    if (v % 5 === 0) {
        c.fillStyle = hat;
        cardOval(c, ox, oy, 0.5, 0.24, 14, 8);
        c.fillRect(ox + 0.24 * CELL_W, oy + 0.26 * CELL_H, 0.52 * CELL_W, 0.06 * CELL_H);
    } else {
        c.fillStyle = "#F7F1E6";
        cardOval(c, ox, oy, 0.41, 0.40, 2.1, 2.2);
        cardOval(c, ox, oy, 0.59, 0.40, 2.1, 2.2);
        c.fillStyle = "#241C18";
        cardOval(c, ox, oy, 0.41, 0.41, 1.3, 1.4);
        cardOval(c, ox, oy, 0.59, 0.41, 1.3, 1.4);
    }
    c.restore();
}

function paintAtlas(night) {
    const canvas = document.createElement("canvas");
    canvas.width = COLS * CELL_W; canvas.height = ROWS * CELL_H;
    const c = canvas.getContext("2d");
    c.clearRect(0, 0, canvas.width, canvas.height);
    for (let v = 0; v < VARIANTS; v++) {
        const ox = (v % COLS) * CELL_W, oy = ((v / COLS) | 0) * CELL_H;
        paintFigure(c, ox, oy, v, night, true);
        paintFigure(c, ox, oy, v, night, false);
    }
    for (let v = 0; v < TOP_VARIANTS; v++) paintTop(c, v * CELL_W, FIG_ROWS * CELL_H, v, night);
    return canvas;
}

function evenSample(seats, cap) {
    if (seats.length <= cap) return seats;
    const out = new Array(cap), n = seats.length;
    for (let i = 0; i < cap; i++) out[i] = seats[Math.min(n - 1, Math.floor(((i + 0.5) * n) / cap))];
    return out;
}

const Tmp = {};

function place(mesh, list, extra) {
    const m = new Tmp.Matrix4(), turn = new Tmp.Matrix4(), move = new Tmp.Matrix4(), scale = new Tmp.Vector3();
    list.forEach((seat, i) => {
        const seed = seat.seed || i;
        const tall = 0.94 + (hash(seed) % 9) * 0.012;
        const wide = 0.96 + (hash(seed + 5) % 5) * 0.014;
        const yawJ = ((hash(seed + 8) % 7) - 3) * 1.2;
        turn.makeRotationY((((seat.yaw || 0) + yawJ) * Math.PI) / 180);
        const zNudge = extra && extra.z ? extra.z : 0;
        const yNudge = extra && extra.y ? extra.y : 0;
        move.makeTranslation(seat.x, seat.y + yNudge, seat.z);
        m.multiplyMatrices(move, turn);
        if (zNudge) {
            const fwd = new Tmp.Matrix4();
            fwd.makeTranslation(0, 0, zNudge);
            m.multiply(fwd);
        }
        m.scale(scale.set(wide, tall, wide));
        mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
}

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

/** Seat pan as one upward face. The box sides never read from the match cameras and cost most of the seat budget. */
function panGeo(T) {
    const x = 19, z = 13, g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([-x, 0, z, x, 0, z, x, 0, -z, -x, 0, -z], 3));
    g.setAttribute("normal", new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute("color", new T.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
}

/** Seat backs and pans, darker navy so people sit in front of them. */
export function makeSeatMesh(T, seats) {
    Tmp.Matrix4 = T.Matrix4; Tmp.Vector3 = T.Vector3;
    const list = Array.isArray(seats) ? seats : [];
    const navy = list.filter((s) => !s.gold), gold = list.filter((s) => s.gold);
    const group = new T.Group(), geos = [], mats = [];
    const add = (bucket, hex, pan) => {
        if (!bucket.length) return;
        const geo = pan ? panGeo(T) : boxGeo(T, 36, 28, 4.4, 2);
        const mat = new T.MeshBasicMaterial({ color: hex, vertexColors: true });
        const mesh = new T.InstancedMesh(geo, mat, bucket.length);
        place(mesh, bucket.map((s) => ({ ...s, z: s.z + (pan ? 8 : -10), y: s.y - (pan ? 6 : 2) })));
        group.add(mesh); geos.push(geo); mats.push(mat);
    };
    add(navy, "#10244A", false);
    add(gold, "#6E5A28", false);
    add(list, "#12203A", true);
    return { mesh: group, end() { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); } };
}

function crowdGeo(T) {
    const hw = SPRITE_W / 2, hd = SPRITE_D / 2, tall = SPRITE_H, tw = TOP_W / 2, td = TOP_D / 2, ty = TOP_Y;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([
        -hw, 0, 0, hw, 0, 0, hw, tall, 0, -hw, tall, 0,
        0, 0, -hd, 0, 0, hd, 0, tall, hd, 0, tall, -hd,
        -tw, ty, -td, tw, ty, -td, tw, ty, td, -tw, ty, td,
    ], 3));
    g.setAttribute("uv", new T.Float32BufferAttribute([
        0, 0, 1, 0, 1, 1, 0, 1,
        0, 0, 1, 0, 1, 1, 0, 1,
        0, 0, 1, 0, 1, 1, 0, 1,
    ], 2));
    g.setAttribute("part", new T.Float32BufferAttribute([0, 0, 0, 0, 2, 2, 2, 2, 1, 1, 1, 1], 1));
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 8, 10, 11]);
    return g;
}

export function makeCrowdMesh(T, seats, night, M) {
    if (!T.InstancedMesh || !T.InstancedBufferAttribute) throw new Error("no instanced crowd");
    Tmp.Matrix4 = T.Matrix4; Tmp.Vector3 = T.Vector3;
    const list = evenSample(Array.isArray(seats) ? seats : [], CAP);
    const tex = new T.CanvasTexture(paintAtlas(!!night));
    tex.colorSpace = T.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = T.LinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.needsUpdate = true;
    const geo = crowdGeo(T);
    const atlas = new Float32Array(Math.max(1, list.length));
    const tint = new Float32Array(Math.max(1, list.length));
    for (let i = 0; i < list.length; i++) {
        atlas[i] = hash((list[i].seed || i) + 19) % VARIANTS;
        tint[i] = 0.92 + (hash((list[i].seed || i) + 27) % 7) * 0.016;
    }
    geo.setAttribute("atlas", new T.InstancedBufferAttribute(atlas, 1));
    geo.setAttribute("tint", new T.InstancedBufferAttribute(tint, 1));
    const insetU = PAD / (COLS * CELL_W), insetV = PAD / (ROWS * CELL_H);
    const mat = new T.ShaderMaterial({
        uniforms: {
            uMap: { value: tex }, uAlpha: { value: ALPHA },
            uGrid: { value: [COLS, ROWS] }, uInset: { value: [insetU, insetV] },
            uNight: { value: night ? 1 : 0 }, uFigRows: { value: FIG_ROWS },
            uTopY: { value: TOP_Y },
        },
        vertexShader: [
            "attribute float atlas;attribute float tint;attribute float part;",
            "uniform vec2 uGrid;uniform vec2 uInset;uniform float uFigRows;uniform float uTopY;",
            "varying vec2 vUv;varying float vTint;varying float vH;varying float vPart;varying float vSteep;varying float vFace;",
            "void main(){",
            "float col=mod(atlas,uGrid.x);",
            "float row=part>0.5&&part<1.5?uFigRows:floor(atlas/uGrid.x);",
            "vec2 cell=vec2(1.0/uGrid.x,1.0/uGrid.y);",
            "vec2 uv0=vec2(col*cell.x,1.0-(row+1.0)*cell.y);",
            "vUv=part>0.5&&part<1.5?uv0+uv*cell:uv0+uInset+uv*(cell-2.0*uInset);",
            "vTint=tint;vH=uv.y;vPart=part;",
            "vec4 world=modelMatrix*instanceMatrix*vec4(position,1.0);",
            "vec3 toCam=cameraPosition-world.xyz;vSteep=normalize(toCam).y;",
            "vec3 view=normalize(toCam);",
            "vec3 nFront=normalize(mat3(instanceMatrix)*vec3(0.0,0.0,1.0));",
            "vec3 nSide=normalize(mat3(instanceMatrix)*vec3(1.0,0.0,0.0));",
            "vFace=part>1.5?abs(dot(nSide,view)):abs(dot(nFront,view));",
            "if(part>0.5&&part<1.5){",
            "vec4 center=modelMatrix*instanceMatrix*vec4(0.0,uTopY,0.0,1.0);",
            "vec3 toward=normalize(cameraPosition-center.xyz);",
            "vec3 right=cross(vec3(0.0,1.0,0.0),toward);",
            "if(dot(right,right)<0.0001)right=vec3(1.0,0.0,0.0);else right=normalize(right);",
            "vec3 up=normalize(cross(toward,right));",
            "float sx=length(vec3(instanceMatrix[0]));float sz=length(vec3(instanceMatrix[2]));",
            "world.xyz=center.xyz+right*position.x*sx+up*(-position.z)*sz;",
            "world.y+=6.0;vSteep=toward.y;",
            "}",
            "gl_Position=projectionMatrix*viewMatrix*world;",
            "}",
        ].join(""),
        fragmentShader: [
            "uniform sampler2D uMap;uniform float uAlpha;uniform float uNight;",
            "varying vec2 vUv;varying float vTint;varying float vH;varying float vPart;varying float vSteep;varying float vFace;",
            "void main(){",
            "bool top=vPart>0.5&&vPart<1.5;",
            "if(top&&vSteep<0.58)discard;",
            "if(!top&&vSteep>=0.58)discard;",
            "if(!top&&vFace<0.34)discard;",
            "vec4 c=texture2D(uMap,vUv);if(c.a<uAlpha)discard;",
            "float shade=top?1.0:mix(0.90,1.04,vH);",
            "vec3 rgb=c.rgb*vTint*shade;",
            "if(uNight>0.5){rgb=min(vec3(1.0),rgb*vec3(0.96,0.97,1.0));}",
            "gl_FragColor=vec4(rgb,1.0);",
            "}",
        ].join(""),
        side: T.DoubleSide, transparent: false, depthWrite: true,
    });
    const mesh = new T.InstancedMesh(geo, mat, Math.max(1, list.length));
    if (list.length) place(mesh, list, { z: 4, y: 2 });
    else { const m = new T.Matrix4(); m.makeScale(0, 0, 0); mesh.setMatrixAt(0, m); }
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    void M;
    return { mesh, end() { geo.dispose(); mat.dispose(); tex.dispose(); if (mesh.dispose) mesh.dispose(); } };
}
