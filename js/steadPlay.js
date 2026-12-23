/* ==========================================
   Anchor Board — Cloudstead on a student's Chromebook (play.html, loaded only for a Cloudstead game). Dec 23 2026.
   An island in the sky to build on. Everything runs here, with the rules in js/steadCore.js, the blocks in js/steadBlocks.js,
   moving and pointing in js/steadWalk.js and the picture in js/steadView.js; js/soloGame.js keeps the game safe, saves it and
   asks the questions.

   One way to play for a trackpad, a mouse and a finger: point and click (or tap) to use what's in hand; press and drag to look
   around; hold a finger still to dig. Two fingers on a trackpad look around too. Mouse look (the pointer hidden, a cross in the
   middle) is there for anyone who likes it: L.

   Saves: none while they build. One if 90 seconds pass with answers not sent yet, one when they send their island to the
   teacher (at most one a minute), and one when time is up. The build goes inside those same saves.
   js/arenaPlay.js hands over the screen and lends U (js/play.js).

   Dec 23 (Eddie: "all of the small mechanics"): digging takes a moment (hold; cracks spread; soil sooner than stone) and the block
   pops out to be walked over; water runs, carries things and is scooped with a bucket; sand falls; a felled tree lets go of its
   leaves; run, creep and swim; what's in hand is in view. The rules are js/steadLife.js, the drawing js/steadThings.js. None of
   it saves anything new, and nothing a student earned can be lost.

   Dec 23, Blueprints (bp, js/steadDraft.js): math problems whose answer is the build. No crates and no question screen; the
   blocks never run out, digging is instant, and they start in the air in front of the sheet.
========================================== */
import * as R from "./steadCore.js?v=4";
import * as B from "./steadBlocks.js?v=2";
import * as P from "./steadPlans.js?v=2";
import * as Q from "./steadWalk.js?v=2";
import * as Y from "./steadLife.js?v=2";
import { soloGame, lineIcon } from "./soloGame.js?v=4";
import { drafting } from "./steadDraft.js?v=3";

const { W, H, ID, BLOCKS, OPAQUE, SOLID, at, inside, MID, GROUND } = B, LAB = typeof window !== "undefined" && (!!window.__wickLab || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const SLOTS = 8, REACH = 7, SEND_GAP = 60000, SLOP = 6, WATER = ID.water, LAYER = W * W, CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const ICON = {
    dig: '<path d="M4 20 13.500 10.500"/><path d="M6.500 4.500C11 3 17.500 6 19.500 13.500 17 11 13.500 7.500 6.500 4.500z"/>', crate: '<path d="M4 8.500 12 4l8 4.500v8L12 21l-8-4.500zM4 8.500l8 4.500 8-4.500M12 13v8"/>', star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
    tower: '<path d="M9 21 10 9h4l1 12zM8.500 9h7M10 9V6l2-3 2 3v3M9.600 14h4.800M7 21h10"/>', sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', ask: '<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    fill: '<path d="M4 9l8-4 8 4v7l-8 4-8-4zM4 9l8 4 8-4M12 13v7"/><path d="M8 7l8 4M16 7l-8 4"/>', walls: '<path d="M4 5h16v14H4zM8 9h8v6H8z"/>', mirror: '<path d="M12 3v18"/><path d="M9 7 3 17h6zM15 7l6 10h-6z"/>', bag: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>', undo: '<path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9"/>',
    send: '<path d="M4 5h16v11H4zM9 20h6M12 16v4M9 11l3-3 3 3M12 8v5"/>', cam: '<circle cx="12" cy="7" r="3.200"/><path d="M5.500 20a6.500 6.500 0 0 1 13 0"/>', look: '<path d="M12 4v4M12 16v4M4 12h4M16 12h4"/><circle cx="12" cy="12" r="1.200"/>', up: '<path d="M5 15l7-7 7 7"/>', down: '<path d="M5 9l7 7 7-7"/>', wings: '<path d="M12 13C10 7 6 5 3 5c0 6 3 10 9 11 6-1 9-5 9-11-3 0-7 2-9 8zM12 13v7"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 16.800v.2"/>',
};
ICON.above = '<path d="M4 15l8-4 8 4-8 4zM12 3v6M9 6.500l3 3 3-3"/>'; ICON.sheet = '<path d="M4 5h16v14H4zM4 10h16M9 5v14"/>';
const icon = (k) => lineIcon(ICON[k]);
/** Which way stairs turn when someone looks this way: the high side is away from them. */
const turnOf = (yaw) => { const x = -Math.sin(yaw), z = -Math.cos(yaw); return Math.abs(z) >= Math.abs(x) ? (z > 0 ? 0 : 2) : x > 0 ? 1 : 3; };
const flipped = (id) => (BLOCKS[id] && BLOCKS[id].s === "stair" && BLOCKS[id].r % 2 ? BLOCKS[id].k + (4 - BLOCKS[id].r) : id);

const prints0 = (m) => !!(m.wk && m.wk.md === "print");
/** After the game: a picture of their own island, to keep. It is made here and goes nowhere. */
let mineNow = "";
export function keepsake(U, card) {
    if (!mineNow) return; const { el, btn } = U, box = el("div", "sdkeep"); card.append(el("h2", "wrh", "Your island"), box); box.append(el("p", "pnote", "Getting your picture ready…"));
    import("./steadPics.js?v=2").then((x) => x.picture(mineNow, 960, 640, 0.6)).then((c) => { box.textContent = ""; if (!c) { box.remove(); return; } c.setAttribute("role", "img"); c.setAttribute("aria-label", "A picture of your island"); box.append(c, btn("pbtn ghost", "Save picture", () => { const l = document.createElement("a"); l.download = "my-island.png"; l.href = c.toDataURL("image/png"); l.click(); })); }, () => box.remove());
}

/** One student's game. U: what js/arenaPlay.js lends. Returns { el, view(m), stop() }. */
export function mountStead(U, m0) {
    const { el, btn, ST } = U, root = el("div", "wickg steadg"), canvas = el("canvas", "wkmap"); root.append(canvas, el("div", "sddeep")); root.setAttribute("aria-live", "off");
    canvas.tabIndex = 0; canvas.setAttribute("role", "application"); canvas.setAttribute("aria-label", prints0(m0) ? "Cloudstead blueprint. W A S D to move, Space and Shift to go up and down, T to look from above. Click to build. 1 to dig. The problem and Check my build are in the panel." : "Cloudstead. W A S D to walk, the left and right arrows to turn, W twice to run, Shift to creep, Space to jump. Click to build. 1 to dig, then hold on a block. Q to drop one. E to answer a question.");
    let V = null, view = null, land = null, ghost = null, mirrorLine = null, box = null, box2 = null, crate = null, tower = null, a = null, stage = 0, first = null, life = null, TH = null, things = null, me = null, art = null, dead = false, no3d = false, raf = 0, last = 0, t = 0, left = 0;
    let slot = 1, bar = [], tool = "", mirror = false, corner = null, foot2 = null, aim = null, yaw = 0, pitch = -0.12, third = false, locked = false, board = null, rank = 0, dirty = 0, sentAt = 0, sentB = "", pets = [], kid = null, kidMod = null, plan = null, left2 = 0, hop = 0, stride = 0, going = 0, swing = 0, towerAt = -1, undo = [], hot = "", told = {}, lap = 0, turning = 0, crk = null, rest = 0, running = false, digKey = false, fov0 = 68, low = 0, wasUnder = false, tipT = 0, tipX = "", got = new Set(), backAt = -99;
    const keys = new Set(), stick = { x: 0, y: 0 }, ptr = { x: 0, y: 0, on: false, touch: false, down: null }, press = { jump: false, up: false, down: false };
    const plain = m0.wk && m0.wk.md !== "plan", prints = !!(m0.wk && m0.wk.md === "print"), alone = !!U.solo; let bp = null;

    const nBlocks = (n) => n + (n === 1 ? " block" : " blocks");
    const G = soloGame(U, m0, {
        key: "stead", rules: R, root,
        words: { loading: "Finding your island…", back: (s) => (s.cr && s.cr.length ? "Open your crate" : "Keep building"), backTip: "Back to your island", right: (r) => (S().md === "plan" ? "Right! +" + nBlocks(r.add) : "Right! A crate of " + r.add + " blocks is on its way"), streak: (n) => n + " in a row: a bigger crate", lost: "Keep building. Your island is safe on this Chromebook.", over: "Time!", overSub: alone ? "Adding up everyone's blocks…" : "Your island is on its way to your teacher." },
        flush() { if (bp) bp.keep(); if (S().md === "plan" && plan && lap === S().lap) { const n = Math.min(done(), S().bl); if (n > S().pd) G.happen(["p", n]); } },
        reset() { G.extra.b = ""; G.extra.w = G.extra.bq = null; begin(); }, opened() { quiet(); hud(); }, closed() { last = 0; focus(); hud(); if (S().cr && S().cr.length && !told.crate) { told.crate = 1; } },
        answered(r) { if (r.ok) { if (r.gift) gift(r.gift); bump(cratesChip); } paint(); }, finish() { quiet(); closePane(); if (life) life.gather(); save3(); U.sfx("start"); if (document.pointerLockElement === canvas) document.exitPointerLock(); },
        more(out, over) { if (!a || prints) return; const b = B.write(a, S().sd, stage); if ((over || sendNow) && b !== sentB && b.length <= B.TEXT_MOST) { out.img = b; sentB = b; } sendNow = false; },
        paint: () => paint(), heard: onBoard,
    });
    let sendNow = false; const S = () => G.S, m = () => G.m;

    /* ---------- the bars ---------- */
    const chip = (k, name, cls) => { const c = el("span", "wkchip " + (cls || "")), b = el("b", null, "0"); c.append(icon(k), b); c.title = name; c.setAttribute("role", "img"); c.val = b; c.named = name; return c; };
    const top = el("div", "wkbar"), mine = el("div", "wkglass wkmine"), cratesChip = chip(prints ? "sheet" : "crate", prints ? "Blueprints built" : plain ? "Crates to open" : "Blocks to place", "sp"), giftT = el("span", "sdgift"); mine.append(cratesChip, giftT);
    const val = el("div", "wkglass wkval"), vt = el("span", "wkvt", ""), track = el("i", "wktrack"), fill = el("i", "wkfill"); track.append(fill); val.append(icon(plain ? "tower" : "fill"), vt, track);
    const side = el("div", "wkglass wkside"), pts = el("span", "wkpts"), tm = el("span", "wktime"), tmb = el("b", null, ""); tm.append(icon("clock"), tmb); const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); sound(); U.sfx("tap"); }); side.append(pts, tm, snd); if (U.leave) { const x = btn("wksnd", null, () => { save3(); U.leave(); }); x.append(icon("x")); x.title = "Back to the Arcade"; x.setAttribute("aria-label", "Back to the Arcade"); side.append(x); } top.append(mine, val, side);
    const foot = el("div", "wkfoot sdfoot"), hint = el("div", "wkhint"), acts = el("div", "sdacts"), ask = btn("pbtn go wkact", null, () => G.open()), openB = btn("pbtn go wkact sdopen", null, () => openCrate()), show = btn("pbtn ghost wkact sdshow", null, () => sendIt()); hint.setAttribute("role", "status");
    ask.append(icon("ask"), el("span", null, plain ? "Answer for a crate" : "Answer for blocks"), el("kbd", null, "E")); openB.append(icon("crate"), el("span", null, "Open crate"), el("kbd", null, "O")); show.append(icon("send"), el("span", null, "Show the class")); show.title = "Send your island to your teacher, who can put it on the board"; acts.append(openB, ask, show);
    const belt = el("div", "wkglass sdbelt"); belt.setAttribute("role", "toolbar"); belt.setAttribute("aria-label", "What's in your hand"); foot.append(hint, acts, belt); if (prints) root.append(hint);
    if (prints) bp = drafting({ U, G, S, icon, host: { get a() { return a; }, lay: (l, x) => lay(l, x), burst: (...x) => view && view.burst(...x), paint: () => paint(), done: () => { tool = ""; corner = foot2 = null; undo = []; tellTools(); }, show: (fn) => { fn(a); if (view) { relight(); Q.free(me, a); } }, reset: () => { begin(); if (view) relight(); stand(from); paint(); focus(); } } });
    const tools = el("div", "wkglass sdtools"), tb = (k, label, key, fn) => { const b = btn("sdtool " + k, null, () => { fn(); U.sfx("tap"); focus(); }); b.append(icon(k), el("span", null, label)); b.title = label + (key ? " (" + key + ")" : ""); return b; };
    const fillB = tb("fill", "Fill", "F", () => nextTool()), mirB = tb("mirror", "Mirror", "M", () => setMirror(!mirror)), undoB = tb("undo", "Undo", "Z", () => undoOne()), flyB = tb("wings", "Fly", "Space twice", () => fly(!me.fly)), camB = tb("cam", "View", "V", () => setThird(!third)), lookB = tb("look", "Mouse", "L", () => lock()), topB = tb("above", "Above", "T", () => stand(from === "top" ? "" : "top")); topB.hidden = !bp; tools.append(fillB, mirB, undoB, topB, flyB, camB, lookB);
    const sign = el("div", "msign"); sign.hidden = true; sign.setAttribute("role", "status"); const cross = el("div", "sdcross"); cross.hidden = true; const tag = el("div", "sdtag"); tag.hidden = true;
    const pane = el("section", "sdpane"); pane.hidden = true; pane.tabIndex = -1; pane.setAttribute("role", "dialog");
    /* fingers: a stick on the left, jump on the right */
    const pad = el("div", "sdpad"), nub = el("i"), ring = el("div", "sdstick"); ring.append(nub); ring.setAttribute("aria-hidden", "true"); const hold = (k, label, on, off) => { const b = el("button", "mbtn " + k); b.type = "button"; b.append(icon(k)); b.setAttribute("aria-label", label); b.addEventListener("pointerdown", (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } b.classList.add("on"); on(); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => b.addEventListener(n, () => { b.classList.remove("on"); off(); })); return b; };
    const upB = hold("up", "Jump. Twice to fly", () => jumpKey(), () => { press.up = false; }), downB = hold("down", "Go down", () => { press.down = true; }, () => { press.down = false; }), pr = el("div", "sdpr"); pr.append(upB, downB); pad.append(ring, pr);
    { let id = null; const move = (e) => { const r = ring.getBoundingClientRect(), k = r.width / 2, x = (e.clientX - r.left - k) / k, y = (e.clientY - r.top - k) / k, far = Math.hypot(x, y), d = Math.max(1, far); running = far > 1.5 && y < far * -0.6; stick.x = x / d; stick.y = y / d; nub.style.transform = "translate(" + stick.x * k * 0.55 + "px," + stick.y * k * 0.55 + "px)"; }, end = () => { if (id != null) running = false; id = null; stick.x = stick.y = 0; nub.style.transform = ""; }; ring.addEventListener("pointerdown", (e) => { e.preventDefault(); id = e.pointerId; try { ring.setPointerCapture(id); } catch (x) { /* ok */ } move(e); }); ring.addEventListener("pointermove", (e) => { if (e.pointerId === id) move(e); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => ring.addEventListener(n, end)); }
    const race = el("div", "wkglass sdrace"); race.hidden = true;
    root.append(top, race, sign, cross, tag, tools, foot, pad, pane, G.cover); if (bp) { root.classList.add("prints"); foot.before(bp.el); }
    const fingers = () => { if (!root.classList.contains("touch")) { root.classList.add("touch"); size(); } }; if (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches) root.classList.add("touch");
    function sound() { snd.hidden = !!(ST.room && ST.room.snd === false); const on = U.store.get("mute") !== "1"; snd.textContent = ""; snd.append(icon(on ? "sound" : "mute")); snd.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); snd.setAttribute("aria-pressed", String(on)); }
    const say = (text, cls) => { document.querySelectorAll(".ptoast").forEach((x) => x.remove()); U.toast(text, cls); }, set = (e, x) => { if (e.textContent !== x) e.textContent = x; }, bump = (e) => { e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); };
    let signT = 0; function showSign(x, y) { sign.textContent = ""; sign.append(el("b", null, x), el("span", null, y)); sign.hidden = false; sign.classList.remove("in"); void sign.offsetWidth; sign.classList.add("in"); signT = 3.4; }

    /* ---------- blocks in hand ---------- */
    const held = (id) => (bp ? bp.held : S().md === "plan" ? (turning || lap !== S().lap ? 0 : Math.max(0, S().bl - done())) : R.held(S(), id, first, life.now) + life.spare(id));   // what lies on the ground isn't in hand yet
    const kinds = () => { const l = []; for (let id = 1; id < B.COUNT; id++) if (BLOCKS[id].k === id && (held(id) > 0 || id === WATER)) l.push(id); return l; };   // everyone has a bucket, empty or not
    /** New kinds take empty places in the belt; one that has run out gives its place up. */
    function stock(want) { if (S().md !== "free") return; for (const id of want || kinds()) { if (id === WATER || bar.includes(id) || held(id) < 1) continue; let i = bar.findIndex((x) => !x); if (i < 0 && bar.length < SLOTS) i = bar.length; if (i < 0) i = bar.findIndex((x) => x !== WATER && held(x) < 1); if (i >= 0) bar[i] = id; } while (bar.length < SLOTS) bar.push(0); if (!bar.includes(WATER) && !bar[SLOTS - 1]) bar[SLOTS - 1] = WATER; }
    const inHand = () => (slot > 0 ? bar[slot - 1] || 0 : 0), pics = new Map(), picOf = (id, px, pail) => { const k = id + "|" + px + (pail ? "|" + pail : ""); if (!pics.has(k)) pics.set(k, pail ? TH.bucketIcon(px, pail > 1) : V.blockIcon(art, BLOCKS[id], px)); const c = pics.get(k), d = document.createElement("canvas"); d.width = d.height = px; d.getContext("2d").drawImage(c, 0, 0); return d; };
    function drawBelt() {
        if (!a || !art) return; if (S().md === "plan") { belt.hidden = true; return; } const key = JSON.stringify([slot, bar, bar.map((id) => (id && !bp ? held(id) : 0)), tool, mirror]); if (key === hot) return; hot = key; belt.textContent = "";
        const b0 = btn("sdslot dig" + (slot === 0 ? " on" : ""), null, () => pick(0)); b0.append(icon("dig"), el("small", null, "Dig")); b0.setAttribute("aria-pressed", String(slot === 0)); b0.title = "Dig (1)"; belt.append(b0);
        bar.forEach((id, i) => { const n = id ? held(id) : 0, pail = id === WATER ? (n ? 2 : 1) : 0, b = btn("sdslot" + (slot === i + 1 ? " on" : "") + (id && !n && !pail ? " out" : "") + (got.has(id) && id ? " got" : ""), null, () => { if (id) pick(i + 1); else openBag(); }); if (id) { b.append(picOf(id, 72, pail), el("small", null, bp ? BLOCKS[id].n.split(" ")[0] : pail === 1 ? "Empty" : String(n))); b.title = (pail ? "Bucket" : BLOCKS[id].n) + " (" + (i + 2) + ")"; b.setAttribute("aria-label", bp ? BLOCKS[id].n : pail ? "Bucket, " + (n ? n + " of water" : "empty") : BLOCKS[id].n + ", " + n + " left"); } else { b.classList.add("none"); b.setAttribute("aria-label", "Empty. Opens your blocks"); } b.setAttribute("aria-pressed", String(slot === i + 1)); belt.append(b); }); got.clear();
        if (bp) return; const more = btn("sdslot bag", null, () => openBag()); more.append(icon("bag"), el("small", null, "All")); more.title = "All your blocks (B)"; belt.append(more);
    }
    function pick(i) { slot = clamp(i, 0, bp ? bar.length : SLOTS); corner = foot2 = null; if (S().md === "free") { const tch = root.classList.contains("touch"); if (inHand() === WATER && !told.pail) { told.pail = 1; tip((tch ? "Tap" : "Click") + " water to fill your bucket. " + (tch ? "Tap" : "Click") + " the ground to pour it."); } else if (slot === 0 && !told.dig) { told.dig = 1; tip("Hold on a block to dig it. Soil is quick, stone is slow."); } } U.sfx("tap"); drawBelt(); hud(); focus(); }

    /* ---------- the island ---------- */
    let from = ""; const off = [0, 0];   // blueprints: where they stand, and how far the picture's middle is moved out from under the card
    function begin() {
        const s = S(); stage = R.stageOf(s); const was = typeof G.extra.b === "string" ? B.read(G.extra.b) : null; corner = foot2 = null; undo = []; crk = null; bar = Array.isArray(G.extra.h) ? G.extra.h.slice(0, SLOTS) : [];
        if (s.md === "plan") { lap = s.lap; turning = 0; plan = new Map(P.planPlaces(s.pn)); a = P.planIsland(s.sd); if (was && G.extra.lap === lap) for (const [i, id] of plan) if (was.a[i] === id) a[i] = id; }
        else if (bp) { a = P.planIsland(s.sd); bp.set(a); bar = bp.t.blocks.slice(); slot = 1; tool = ""; }
        else { a = was && was.seed === s.sd ? (was.stage < stage ? B.grow(was.a, s.sd, was.stage, stage) : was.a) : B.island(s.sd, stage).slice(); if (was && was.seed === s.sd && was.stage > stage) stage = was.stage; }
        first = B.tally(B.island(s.sd, stage)); alive(!bp && was && was.seed === s.sd ? G.extra.w : null); if (!bp || !me) home(); else Q.free(me, a); tellTools(); if (s.md === "free") { stock(); if (!bar[slot - 1]) slot = 1; } if (view) { relight(); friends(); }
    }
    /** The island comes to life: from here on a is changed only through life.set, which keeps the count. A race's plan stands still. */
    function alive(adj) { life = Y.makeLife(a, S().md !== "free" ? { calm: true } : { own: B.island(S().sd, stage), adj }); crk = null; }
    /** Blueprints: in the air in front of the sheet, or looking straight down on it, always clear of the card. */
    function stand(k) { from = k; const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, slim = w < 760, low = slim && root.classList.contains("touch") ? 186 : 96, top = slim ? 64 + Math.min(bp.el.offsetHeight || 230, h * 0.44) : 0, room = slim ? h - top - low : Math.max(h - 165, h / 2), p = bp.stand(k, fov0, w / h, 1 - (2 * off[0]) / w, h, off[1], room, slim ? top + room / 2 - h / 2 : -16); me.x = p.x; me.y = p.y; me.z = p.z; me.vy = 0; me.fly = true; yaw = p.yaw; pitch = p.pitch; Q.free(me, a); tellTools(); }
    function home() { if (bp) { me = Q.body(MID, 20, 26); stand(""); return; } let x = MID + 0.5, z = MID + (S().md === "plan" ? 8.5 : 2.5), y = GROUND + 1; me = Q.body(x, y, z); Q.free(me, a); yaw = 0; pitch = S().md === "plan" ? 0.07 : -0.1; }
    const done = () => { let n = 0; if (plan) for (const [i, id] of plan) if (a[i] === id) n++; return n; };
    let late = 0; const relight = () => { land.set(a, life.flow.flow); if (ghost) { const g = new Uint8Array(B.N); for (const [i, id] of plan) if (a[i] !== id) g[i] = id; ghost.set(g); } aim = null; };
    function changedNow() { relight(); dirty = Date.now(); if (S().md === "free") stock([]); drawBelt(); paint(); }
    const save3 = () => { if (!a || !dirty) return; dirty = 0; if (bp) { bp.keep(); G.keep(); return; } G.extra.lap = lap; G.extra.b = B.write(a, S().sd, stage); G.extra.w = life.kept(); G.extra.h = bar; G.keep(); };
    /** Put blocks in places: [[place, block]]. Only what they have; the rest is left out. Returns how many went in. */
    function lay(list, sound0) {
        const did = [], free = S().md === "free"; let bare = 0;
        for (const [i, id] of list) {
            const old = a[i]; if (old === id) continue;
            if (id) {
                if (held(free ? BLOCKS[id].k : id) < 1) continue; if (free && Y.PLANT[id] && (i < LAYER || !SOLID[a[i - LAYER]])) { bare++; continue; }
                if (SOLID[id] && !bp) { a[i] = id; const stuck = Q.hits(a, me.x, me.y, me.z); a[i] = old; if (stuck) { const y = Math.floor(i / LAYER); if (list.length > 1 || y + 1 - me.y > 1.05 || me.fly || me.y - y >= 0.6) continue; a[i] = id; const up = !Q.hits(a, me.x, y + 1, me.z); a[i] = old; if (!up) continue; me.y = y + 1.001; } }
            }
            life.set(i, id); did.push([i, old, id]);
        }
        if (bare && !did.length) { U.sfx("miss"); say("Flowers need a block under them."); } if (!did.length) return 0; remember(did); const kind = Y.madeOf(did[0][2] || did[0][1]);
        for (const [i, old, id] of did.slice(0, 24)) { const [x, y, z] = spot(i), b = BLOCKS[id || old]; view.burst(x + 0.5, y + 0.5, z + 0.5, id ? 3 : did.length > 6 ? 5 : 12, () => view.shade(b.t[1]), id ? { up: 1.2, out: 1.6, size: 0.07, life: 0.35 } : {}); }
        U.sfx(sound0 || (list[0][1] ? (kind === "water" ? "pour" : "place") : "out" + kind), 0.94 + Math.random() * 0.12); if (!sound0 && list[0][1] && kind !== "water") U.sfx("hit" + kind, 0.9); swing = 1; if (undo.length === 1) hud(); if (free) life.touch(did.map((x) => x[0])); if (bp) Q.free(me, a); changedNow(); return did.length;
    }
    const spot = (i) => { const y = Math.floor(i / LAYER), q = i - y * LAYER, z = Math.floor(q / W); return [q - z * W, y, z]; }, remember = (did) => { undo.push(did); if (undo.length > 40) undo.shift(); };
    function undoOne() {
        if (bp && bp.hold) return;
        const d = undo.pop(); if (!d) { say("Nothing to undo."); return; } let ok = 0; const free = S().md === "free";
        for (const [i, old, id] of d.slice().reverse()) { if (a[i] !== id) continue; if (old && free) { const k = BLOCKS[old].k, back = BLOCKS[id || 0] && BLOCKS[id].k === k ? 1 : 0; if (held(k) + back < 1 && !life.recall(k)) continue; } life.set(i, old); ok++; }   // one still on the ground is picked up for it
        if (ok && free) life.touch(d.map((x) => x[0])); Q.free(me, a); if (ok) { U.sfx("place", 0.8); changedNow(); }
    }

    /* ---------- digging: hold, and it cracks; let go and the cracks close again ---------- */
    /** The box round a block as it is drawn. */
    const boundsOf = (i) => { const l = B.boxes(a[i]); if (!l.length) return null; const p = spot(i); return [0, 1, 2].map((k) => p[k] + Math.min(...l.map((q) => q[k])) / 16).concat([0, 1, 2].map((k) => p[k] + Math.max(...l.map((q) => q[k + 3])) / 16)); };
    const other = (i) => { if (!mirror) return -1; const [x, y, z] = spot(i), j = at(W - 1 - x, y, z); return j === i || !a[j] || a[j] === WATER ? -1 : j; };
    /** s seconds of digging at whatever they point at. */
    function hew(s) {
        if (!aim || plan || G.over || G.paused()) return; if (bp) { if (rest <= 0) { const l = bp.click(aim, true, 0); if (l) { lay(l); rest = 0.16; aim = find(); } } return; } const i = at(aim.x, aim.y, aim.z), id = a[i]; if (!id || id === WATER) return; if (rest > 0) return; const kind = Y.madeOf(id), whole = Y.digTime(id); if (!crk || crk.i !== i || crk.id !== id) crk = { i, id, p: 0, at: t, next: 0 };
        crk.at = t; crk.p += whole > 0 ? s / whole : 1; if (crk.p >= 1) { broke(i, id, kind); return; }
        if (t >= crk.next) { crk.next = t + 0.17; swing = 1; U.sfx("hit" + kind, 0.88 + Math.random() * 0.24); const n = aim.n, c = [aim.x + 0.5 + n[0] * 0.54, aim.y + 0.5 + n[1] * 0.54, aim.z + 0.5 + n[2] * 0.54]; view.burst(...c, 3, () => view.shade(BLOCKS[id].t[n[1] > 0 ? 0 : 1]), { up: 1.6, out: 1.5, size: 0.075, life: 0.45 }); }
    }
    /** It's through: the block pops out and lies there until someone walks by. */
    function broke(i, id, kind) {
        const l = [i, other(i)].filter((x) => x >= 0), did = []; crk = null; rest = Y.digTime(id) > 0 ? 0.1 : 0.16; swing = 1; for (const j of l) { const b = BLOCKS[a[j]], [x, y, z] = spot(j); did.push([j, a[j], 0]); view.burst(x + 0.5, y + 0.5, z + 0.5, 20, () => view.shade(b.t[1]), { size: 0.075, life: 0.6 }); life.pluck(j); } life.touch(l); remember(did); U.sfx("out" + kind, 0.92 + Math.random() * 0.16); told.dug = (told.dug || 0) + 1; hud(); changedNow();
    }
    /** The bucket: water in from a spring, or out onto the island. */
    function bucket() {
        const i = at(aim.x, aim.y, aim.z); if (a[i] === WATER) { const l = pair([[[aim.x, aim.y, aim.z], 0]]).map(([q]) => at(...q)).filter((j) => a[j] === WATER); l.forEach((j) => life.set(j, 0)); life.touch(l); remember(l.map((j) => [j, WATER, 0])); U.sfx("scoop", 0.95 + Math.random() * 0.1); swing = 1; view.burst(aim.x + 0.5, aim.y + 0.9, aim.z + 0.5, 8, SPRAY, { up: 2.4, out: 1.2, size: 0.07, life: 0.4 }); told.scoop = 1; changedNow(); return; }
        if (!inside(...aim.p)) { say("That's as far as your island's sky goes."); return; } if (held(WATER) < 1) { U.sfx("miss"); say("Your bucket is empty. " + (root.classList.contains("touch") ? "Tap" : "Click") + " some water to fill it."); return; } if (SOLID[a[at(...aim.p)]]) return; putAll([[aim.p, WATER]]);
    }
    const SPRAY = [[0.75, 0.9, 1], [0.45, 0.75, 0.96], [1, 1, 1]];
    /** Throw one of what's in hand. */
    function toss() { const id = inHand(); if (!id || plan || bp || id === WATER || held(id) < 1) return; const d = look(); life.pop(me.x + d[0] * 0.4, me.y + 1.25, me.z + d[2] * 0.4, id, 1, [d[0] * 6.5, d[1] * 5 + 2.2, d[2] * 6.5], 1.6); U.sfx("toss", 0.9 + Math.random() * 0.2); swing = 1; drawBelt(); }
    /** What the island did by itself since the last frame. */
    function heard(r) {
        if (r.blocks) { relight(); dirty = Date.now(); if (Q.hits(a, me.x, me.y, me.z)) Q.free(me, a); } else if (r.wet) land.wet(a, life.flow.flow); let n = 0, leaf = 0, up = 0;
        for (const [k, id, x, y, z] of r.said) { if (k === "got") { up++; got.add(id); } else if (k === "back") n += x; else if (k === "thud") { U.sfx("outsand", 0.8); view.burst(x, y + 0.1, z, 6, () => view.shade(BLOCKS[id].t[1]), { up: 1, out: 1.8, size: 0.08, life: 0.4 }); } else if (k === "leaf" && leaf++ < 4) view.burst(x, y, z, 4, () => view.shade(BLOCKS[id].t[1]), { up: 0.6, out: 1.4, size: 0.1, life: 0.9, fall: 5 }); }
        if (leaf) U.sfx("stepleaf", 0.8 + Math.random() * 0.4); if (up) { told.got = (told.got || 0) + up; stock([...got]); U.sfx("pickup", 0.85 + Math.random() * 0.5); hot = ""; if (told.got === 1 || told.got === 6) hud(); } if (n && t - backAt > 6) { backAt = t; say("The clouds caught what fell and put it back in your bag."); } if (up || n || r.blocks) drawBelt();
    }
    /** Is it the digging tool they are using right now? */
    const digging = () => slot === 0 || digKey || !!(ptr.down && (ptr.down.on || ptr.down.dig));
    const tip = (x, s = 8) => { tipX = x; tipT = s; hud(); };

    /* ---------- pointing ---------- */
    const look = () => { const c = Math.cos(pitch); return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; };
    let camAt = [0, 0, 0]; const rayOf = (px, py) => { const w = canvas.clientWidth, h = canvas.clientHeight, f = Math.tan((view.cam.fov * Math.PI) / 360), x = (((px + off[0]) / w) * 2 - 1) * f * (w / h), y = (1 - ((py + off[1]) / h) * 2) * f, c = Math.cos(pitch), s = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), v = [x, y * c + s, -c + y * s], n = Math.hypot(...v); return [(v[0] * cy + v[2] * sy) / n, v[1] / n, (-v[0] * sy + v[2] * cy) / n]; };
    /** Where the pointer is on the island: { x, y, z the block, n its side, p the place a new one would go, on: a place in the plan }. */
    function find() {
        const w = canvas.clientWidth, h = canvas.clientHeight, dir = locked || !ptr.on ? look() : rayOf(ptr.x, ptr.y), far = (bp ? 44 : plan ? 17 : REACH) + (third ? 5 : 0); const hit = Q.point(a, camAt, dir, far + (tool ? 9 : 0), plan ? (id, i) => id || (plan.has(i) ? plan.get(i) : 0) : inHand() === WATER && !digging() ? null : (id) => (id === WATER ? 0 : id)); if (!hit) return null;   // they point through water, unless it's the bucket they hold
        const b = BLOCKS[a[at(hit.x, hit.y, hit.z)]], over = b && (b.s === "plant" || b.s === "water"), p = over ? [hit.x, hit.y, hit.z] : [hit.x + hit.n[0], hit.y + hit.n[1], hit.z + hit.n[2]]; return Object.assign(hit, { p, on: !!plan && !a[at(hit.x, hit.y, hit.z)], dir });
    }
    const pair = (l) => { if (!mirror) return l; const s = new Map(l.map((q) => [q[0].join(), q])); l.forEach(([q, id]) => { const p = [W - 1 - q[0], q[1], q[2]]; if (!s.has(p.join())) s.set(p.join(), [p, flipped(id)]); }); return [...s.values()]; };
    const putAll = (l, snd) => lay(pair(l).filter(([q]) => inside(...q)).map(([q, id]) => [at(...q), id]), snd);
    const boxOf = () => { if (!corner) return null; const q = foot2 || (aim && (slot === 0 ? [aim.x, aim.y, aim.z] : aim.p)); if (!q) return null; const y1 = foot2 ? foot2[3] : corner[1]; const z = [Math.min(corner[0], q[0]), Math.min(corner[1], y1), Math.min(corner[2], q[2]), Math.max(corner[0], q[0]), Math.max(corner[1], y1), Math.max(corner[2], q[2])]; for (let i = 0; i < 3; i++) { z[i] = Math.max(0, z[i]); z[i + 3] = Math.min(i === 1 ? H - 1 : W - 1, z[i + 3]); } return z; };
    const boxList = (b, id) => { const l = [], walls = tool === "walls"; for (let y = b[1]; y <= b[4]; y++) for (let z = b[2]; z <= b[5]; z++) for (let x = b[0]; x <= b[3]; x++) { if (walls && x > b[0] && x < b[3] && z > b[2] && z < b[5]) continue; const o = a[at(x, y, z)]; if (id ? OPAQUE[o] || (o && SOLID[o]) : !o || BLOCKS[o].s === "water") continue; l.push([[x, y, z], id]); } return l; }, filled = (b, id) => (bp ? bp.box(b, id) : boxList(b, id));
    /** Use what's in hand where the pointer is. dig: dig whatever is in hand. */
    function use(dig) {
        if (!aim || G.over || G.paused()) return; const id0 = dig ? 0 : inHand(), id = id0 && BLOCKS[id0].s === "stair" ? id0 + turnOf(yaw) : id0;
        if (plan) {
            if (aim.on && !dig) { if (held(0) < 1) { U.sfx("miss"); say("Out of blocks. A right answer brings " + R.worth(S()) + " more."); return; } const i = at(aim.x, aim.y, aim.z); lay([[i, plan.get(i)]]); planned(); } return;
        }
        if (bp && bp.hold) return; if (slot > 0 && !dig && !id0) { openBag(); return; }
        if (id0 === WATER && !tool) { bucket(); return; }
        if (tool && !dig) {
            const q = slot === 0 ? [aim.x, aim.y, aim.z] : aim.p; if (!corner) { if (!inside(...q)) return; corner = q; U.sfx("tap"); hud(); return; }
            if (!foot2) { foot2 = [q[0], q[1], q[2], corner[1]]; if (!(bp && bp.flat)) { U.sfx("tap"); hud(); return; } }   // a flat blueprint needs no height
            const b = boxOf(), l = b ? filled(b, id) : []; corner = foot2 = null; const n = l.length ? putAll(l, id ? "box" : "crack") : 0; if (id && n < l.length) say(n ? "That used all your " + BLOCKS[id].n.toLowerCase() + ". " + (l.length - n) + " still to go." : "You're out of " + BLOCKS[id].n.toLowerCase() + "."); hud(); return;
        }
        if (dig || slot === 0) { rest = bp ? 0 : rest; hew(0.24); return; }   // one tap is one swing
        if (bp) { const l = bp.click(aim, false, id); if (l) lay(l); return; }
        if (!inside(...aim.p)) { say("That's as far as your island's sky goes."); return; }
        if (held(id0) < 1) { U.sfx("miss"); bump(belt); say("You're out of " + BLOCKS[id0].n.toLowerCase() + ". A right answer brings a new crate."); return; }
        putAll([[aim.p, id]]);
    }
    /** The last block of a plan: a moment to look at it, then the next one. */
    function planned() { const n = done(); if (n < plan.size || turning) { if (U.race) G.saveSoon(); return; } turning = 2.4; U.sfx("win"); U.confetti(170, 0.5, 0.3); showSign("You finished the " + P.PLANS[S().pn].n.toLowerCase() + "!", "Here comes the next plan."); for (const [i] of [...plan].filter((_, k) => k % 9 === 0)) { const y = Math.floor(i / (W * W)), r = i - y * W * W; view.burst((r % W) + 0.5, y + 1, Math.floor(r / W) + 0.5, 3, [[1, 0.85, 0.4], [1, 1, 0.9]], { up: 4, out: 1.5, life: 0.9 }); } paint(); }
    function nextPlan() { if (lap === S().lap) G.happen(["p", S().ps]); G.save(); G.extra.b = ""; undo = []; G.extra.w = null; begin(); view.world && relight(); dirty = Date.now(); showSign("Next plan: " + P.PLANS[S().pn].n, held(0) ? "You have " + nBlocks(held(0)) + " to start." : "Answer a question to get blocks."); paint(); }
    function nextTool() { if (S().md === "plan" || !R.has(S(), "fill") || (bp && (!bp.fills || bp.hold))) return; tool = tool === "" ? "fill" : tool === "fill" && !bp ? "walls" : ""; corner = foot2 = null; tellTools(); hud(); }
    function setMirror(on) { if (!R.has(S(), "mirror")) return; mirror = on; tellTools(); hud(); }
    function tellTools() { const s = S(), f = R.has(s, "fill"), mi = R.has(s, "mirror"); fillB.hidden = !f || s.md === "plan" || !!(bp && bp.t && !bp.fills); mirB.hidden = !mi || s.md === "plan"; flyB.hidden = !R.has(s, "fly"); lookB.hidden = root.classList.contains("touch") || !canvas.requestPointerLock; const k = tool === "walls" ? "walls" : "fill"; if (fillB.dataset.k !== k) { fillB.dataset.k = k; fillB.replaceChildren(icon(k), el("span", null, k === "walls" ? "Walls" : "Fill")); } [[fillB, !!tool], [mirB, mirror], [flyB, !!(me && me.fly)], [camB, third], [lookB, locked], [topB, from === "top"]].forEach(([b, on]) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }); if (mirrorLine) mirrorLine.visible = mirror; downB.hidden = !(me && me.fly); if (bp) camB.hidden = true; }

    /* ---------- crates and gifts ---------- */
    function openCrate() {
        const c = S().cr[0]; if (!c || G.over || G.asking) return; quiet(); const l = R.offer(c), n = R.inside(l[0], c[0]).reduce((s, x) => s + x[1], 0); pane.textContent = ""; pane.dataset.k = "crate"; document.querySelectorAll(".ptoast").forEach((x) => x.remove()); pane.hidden = false; root.classList.add("open"); pane.setAttribute("aria-label", "Pick one set of blocks");
        const h = el("div", "sdph"); h.append(el("h2", null, "Pick one set"), el("span", null, nBlocks(n))); const x = btn("wkx", null, closePane); x.append(icon("x")); x.setAttribute("aria-label", "Later"); h.append(x); const g = el("div", "sdkits");
        l.forEach((kit, i) => { const b = btn("sdkit" + (R.KITS[kit].rare ? " rare" : ""), null, () => take(i)), row = el("div", "sdkb"); b.append(el("b", null, R.KITS[kit].n)); R.inside(kit, c[0]).forEach(([id, k]) => { const q = el("span"); q.append(picOf(id, 96, id === WATER ? 2 : 0), el("small", null, "× " + k)); q.title = BLOCKS[id].n; row.append(q); }); b.append(row, el("kbd", null, String(i + 1))); b.setAttribute("aria-label", R.KITS[kit].n + ": " + R.inside(kit, c[0]).map(([id, k]) => k + " " + BLOCKS[id].n).join(", ")); g.append(b); }); pane.append(h, g); pane.focus({ preventScroll: true }); hud();
    }
    /** The place on the belt to give up when it is full: the one in hand, but never the bucket's. */
    const freeHand = () => { const i = slot > 0 ? slot - 1 : 0; return bar[i] !== WATER ? i : i > 0 ? i - 1 : 1; };
    function take(i) { const r = G.happen(["c", i]); if (!r) return; closePane(); if (crate) { const p = crate.position; view.burst(p.x, p.y + 0.6, p.z, 30, [[0.95, 0.7, 0.24], [1, 0.95, 0.8], [0.55, 0.75, 0.95]], { up: 5, out: 3 }); view.scene.remove(crate); crate = null; } U.sfx("box"); const ids = r.got.map((x) => x[0]); stock(ids); const j = bar.indexOf(ids[0]); if (j >= 0) slot = j + 1; else { const s0 = freeHand(); bar[s0] = ids[0]; slot = s0 + 1; } say(R.KITS[r.kit].n + ": " + r.got.map(([id, n]) => n + " " + BLOCKS[id].n.toLowerCase()).join(", "), "good"); drop(); dirty = Date.now(); drawBelt(); paint(); }
    /** The next crate floats down near them. */
    function drop() { if (!view || crate || S().md !== "free" || !S().cr.length) return; const c = S().cr[0]; crate = V.crateToy(view, c[0] + 1); const d = look(), n = Math.hypot(d[0], d[2]) || 1; let x = me.x + (d[0] / n) * 3.4, z = me.z + (d[2] / n) * 3.4; if (Q.floorAt(a, x, H - 1, z) < 0) { x = MID + 0.5; z = MID + 0.5; } x = Math.floor(x) + 0.5; z = Math.floor(z) + 0.5; crate.position.set(x, Math.max(me.y + 9, 24), z); crate.userData.y = Math.max(0, Q.floorAt(a, x, H - 1, z)); crate.userData.v = 0; crate.userData.t = 0; }
    function openBag() {
        if (S().md === "plan" || G.over) return; quiet(); const l = kinds().filter((id) => id !== WATER).concat(WATER); pane.textContent = ""; pane.dataset.k = "bag"; pane.hidden = false; root.classList.add("open"); pane.setAttribute("aria-label", "All your blocks"); const h = el("div", "sdph"); h.append(el("h2", null, "All your blocks"), el("span", null, "Pick one to hold it")); const x = btn("wkx", null, closePane); x.append(icon("x")); x.setAttribute("aria-label", "Close"); h.append(x); const g = el("div", "sdall");
        l.forEach((id) => { const b = btn("sdone", null, () => { let i = bar.indexOf(id); if (i < 0) { i = bar.findIndex((q) => !q || (q !== WATER && held(q) < 1)); if (i < 0) i = freeHand(); bar[i] = id; } closePane(); pick(i + 1); dirty = Date.now(); }); const pail = id === WATER ? (held(id) > 0 ? 2 : 1) : 0; b.append(picOf(id, 96, pail), el("b", null, pail ? "Bucket" : BLOCKS[id].n), el("small", null, pail === 1 ? "Empty" : String(held(id)))); g.append(b); }); pane.append(h, g); pane.focus({ preventScroll: true }); hud();
    }
    function closePane() { if (pane.hidden) return; pane.hidden = true; pane.textContent = ""; pane.dataset.k = ""; root.classList.remove("open"); last = 0; focus(); hud(); }
    function gift(g) { waiting.push(g); } const waiting = [];
    /** Shown once they are back on the island, so it is never missed behind the question. */
    function unwrap() { const g = waiting.shift(); if (!g) return; showSign(g.n + "!", g.k === "fly" && root.classList.contains("touch") ? "Tap jump twice to fly." : g.say); U.sfx("streak"); if (g.k === "grow") { const s1 = R.stageOf(S()); if (s1 > stage) { a = B.grow(a, S().sd, stage, s1); stage = s1; first = B.tally(B.island(S().sd, stage)); const kept = life.kept(); life.gather(); alive(kept); undo = []; Q.free(me, a); for (let i = 0; i < 40; i++) { const q = (i / 40) * TAU, r = B.RADIUS[stage] - 0.8; view.burst(MID + Math.cos(q) * r, GROUND + 1.3, MID + Math.sin(q) * r, 3, [[0.55, 0.85, 0.45], [0.95, 0.85, 0.5]], { up: 6, out: 1.5, life: 1.1 }); } changedNow(); } } if (g.k === "pet") friends(true); tellTools(); paint(); }

    /* ---------- friends ---------- */
    function friends(news) { const n = S().md !== "free" ? 0 : R.gifts(S(), "pet") - waiting.filter((g) => g.k === "pet").length; while (pets.length < n) { const k = pets.length, o = V.petToy(view, (k + (S().sd % 3)) % 3), q = Math.random() * TAU, x = news ? me.x - Math.sin(yaw) * 2.6 : MID + Math.cos(q) * 4, z = news ? me.z - Math.cos(yaw) * 2.6 : MID + Math.sin(q) * 4; pets.push({ o, x, z, y: H, v: 0, yaw: q, tx: x, tz: z, wait: news ? 2.5 : 0.5, hop: 0 }); } }
    function stepPets(dt) { for (const p of pets) { const d = Math.hypot(p.tx - p.x, p.tz - p.z); if (d < 0.15) { p.wait -= dt; if (p.wait <= 0) { const q = Math.random() * TAU, r = 1 + Math.random() * 3; const x = p.x + Math.cos(q) * r, z = p.z + Math.sin(q) * r, f = Q.floorAt(a, x, p.y + 1.3, z); if (f >= 0 && Math.abs(f - p.y) < 1.3) { p.tx = x; p.tz = z; } p.wait = 0.6 + Math.random() * 3; } } else { const s = Math.min(d, 1.1 * dt), x = p.x + ((p.tx - p.x) / d) * s, z = p.z + ((p.tz - p.z) / d) * s, f = Q.floorAt(a, x, p.y + 1.3, z); if (f < 0 || f - p.y > 1.2) { p.tx = p.x; p.tz = p.z; } else { p.x = x; p.z = z; const w = Math.atan2(p.tx - p.x, p.tz - p.z), e = ((w - p.yaw + Math.PI * 3) % TAU) - Math.PI; p.yaw += e * Math.min(1, dt * 8); p.hop += dt * 9; } } let f = Q.floorAt(a, p.x, p.y + 1.1, p.z); if (f < 0) { p.x = p.tx = me.x; p.z = p.tz = me.z; p.y = me.y + 3; f = me.y; } p.v -= 18 * dt; p.y += p.v * dt; if (p.y <= f) { p.y = f; p.v = 0; } p.o.position.set(p.x, p.y + (d >= 0.15 ? Math.abs(Math.sin(p.hop)) * 0.09 : 0), p.z); p.o.rotation.y = p.yaw; } }

    /* ---------- keys, pointer, fingers ---------- */
    const typing = () => { const e = document.activeElement; return !!e && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.isContentEditable); }, focus = () => { try { if (!G.asking && pane.hidden) canvas.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, quiet = () => { keys.clear(); stick.x = stick.y = 0; press.jump = press.up = press.down = digKey = running = false; ptr.down = null; if (document.pointerLockElement === canvas) document.exitPointerLock(); };
    let jumpAt = -9, runAt = -9999, held1 = ""; function fly(on) { if (!R.has(S(), "fly")) return; me.fly = on; if (on) { me.vy = Math.max(me.vy, 3); me.on = false; } tellTools(); }
    function jumpKey() { press.up = true; if (t - jumpAt < 0.32 && R.has(S(), "fly")) { fly(!me.fly); jumpAt = -9; return; } jumpAt = t; press.jump = true; }
    const MOVE = { w: 1, a: 1, s: 1, d: 1, arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1 };
    const onKey = (e) => {
        if (dead || !root.isConnected || e.altKey) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k !== "z") return;
        if (k === "escape") { if (G.asking) { G.close(); e.preventDefault(); } else if (!pane.hidden) { closePane(); e.preventDefault(); } else if (corner) { corner = foot2 = null; hud(); e.preventDefault(); } return; }
        if (!pane.hidden) { if (pane.dataset.k === "crate" && /^[123]$/.test(k)) { if (!e.repeat) take(+k - 1); e.preventDefault(); } else if ((k === "b" && pane.dataset.k === "bag") || (k === "o" && pane.dataset.k === "crate")) { if (!e.repeat) closePane(); held1 = k; e.preventDefault(); } return; }
        if (e.repeat && k === held1) { e.preventDefault(); return; } if (typing() || G.asking || G.over) return; const onBtn = document.activeElement && document.activeElement.tagName === "BUTTON" && (k === " " || k === "enter");
        if (MOVE[k]) { if ((k === "w" || k === "arrowup") && !e.repeat) { const n = performance.now(); if (n - runAt < 320) running = true; runAt = n; } keys.add(k); e.preventDefault(); } else if (k === "shift") press.down = true; else if (k === " " && !onBtn) { if (!e.repeat) jumpKey(); e.preventDefault(); } else if (e.repeat) return;
        else if (bp && /^[eobmvq]$/.test(k)) return; else if (bp && k === "t") stand(from === "top" ? "" : "top"); else if (k === "e") { held1 = k; G.open(); e.preventDefault(); } else if (k === "o") { held1 = k; openCrate(); e.preventDefault(); } else if (k === "b") { held1 = k; openBag(); e.preventDefault(); } else if (/^[1-9]$/.test(k)) pick(+k - 1); else if (k === "f") { nextTool(); U.sfx("tap"); } else if (k === "m") { setMirror(!mirror); U.sfx("tap"); } else if (k === "z") { undoOne(); e.preventDefault(); } else if (k === "v") setThird(!third); else if (k === "l") lock(); else if (k === "q") toss(); else if (k === "x" || (k === "enter" && !onBtn)) { if (!plan && (k === "x" || (slot === 0 && !tool))) { digKey = true; hew(0.1); } else use(k === "x"); e.preventDefault(); }
    }, offKey = (e) => { const k = e.key.toLowerCase(); if (k === held1) held1 = ""; keys.delete(k); if (k === "w" || k === "arrowup") running = false; if (k === "x" || k === "enter") digKey = false; if (k === " ") press.up = false; if (k === "shift") press.down = false; }, onBlur = () => { keys.clear(); press.up = press.down = digKey = running = false; ptr.down = null; };
    document.addEventListener("keydown", onKey); document.addEventListener("keyup", offKey); window.addEventListener("blur", onBlur);
    const place = (e) => { const r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.on = true; ptr.touch = e.pointerType === "touch"; }, turn = (dx, dy, k) => { yaw -= dx * k; pitch = clamp(pitch - dy * k, -1.54, 1.54); };
    canvas.addEventListener("pointerdown", (e) => { if (G.over || !view) return; if (e.pointerType === "touch") fingers(); focus(); const digs = !plan && (e.button === 2 || (slot === 0 && !tool)); if (locked) { ptr.down = { dig: digs, on: digs, at: performance.now(), n: 0, still: true }; aim = find(); if (digs) hew(0.1); else use(e.button === 2); return; } if (ptr.down) return; place(e); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } aim = find(); ptr.down = { id: e.pointerId, x: ptr.x, y: ptr.y, lx: ptr.x, ly: ptr.y, dig: digs, right: e.button === 2, on: false, at: performance.now(), n: 0, still: true, paint: !!(plan && aim && aim.on) }; if (ptr.down.paint) { use(false); ptr.down.n = 1; } });
    canvas.addEventListener("pointermove", (e) => { if (locked) { turn(e.movementX || 0, e.movementY || 0, 0.0024); return; } const d = ptr.down; if (d && d.id !== e.pointerId) return; place(e); if (!d) return; if (d.paint) { aim = find(); if (aim && aim.on && held(0) > 0) use(false); return; } if (d.on) return; if (d.still && Math.hypot(ptr.x - d.x, ptr.y - d.y) > (ptr.touch ? SLOP * 1.6 : SLOP)) d.still = false; if (!d.still && !d.n) turn(-(ptr.x - d.lx), -(ptr.y - d.ly), ptr.touch ? 0.0062 : 0.0052); d.lx = ptr.x; d.ly = ptr.y; });
    canvas.addEventListener("pointerup", (e) => { const d = ptr.down; if (!d || locked) { ptr.down = null; return; } if (d.id !== e.pointerId) return; place(e); if (d.still && !d.n && !d.on) { aim = find(); if (aim) use(d.dig || d.right); } ptr.down = null; if (ptr.touch) ptr.on = false; });
    canvas.addEventListener("pointercancel", () => { ptr.down = null; }); canvas.addEventListener("pointerleave", (e) => { if (!ptr.down && e.pointerType !== "touch") ptr.on = false; }); const noMenu = (e) => e.preventDefault(); root.addEventListener("contextmenu", noMenu);
    canvas.addEventListener("wheel", (e) => { e.preventDefault(); if (G.over) return; const notch = !e.deltaX && Math.abs(e.deltaY) >= 90 && Math.abs(e.deltaY) % 1 === 0; if (notch || e.deltaMode) { if (plan) return; const n = (bp ? bar.length : SLOTS) + 1; pick((slot + (e.deltaY > 0 ? 1 : -1) + n) % n); } else turn(e.deltaX, e.deltaY, 0.0034); }, { passive: false });
    function lock() { if (locked) { document.exitPointerLock(); return; } if (canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not here */ } } } const onLock = () => { locked = document.pointerLockElement === canvas; ptr.down = null; tellTools(); hud(); }; document.addEventListener("pointerlockchange", onLock);
    function setThird(on) { third = on; tellTools(); if (on && !kid && !kidMod) { kidMod = Promise.all([import("./crowd3d.js?v=3"), import("./buddy.js?v=2")]).then(([c, bd]) => { if (dead) return; const T = view.T, body = c.makeCrowd(T).body(U.myLook(m()), 0.4), g = new T.Group(); body.mesh.castShadow = body.mesh.receiveShadow = false; g.scale.set(0.0142, 0.0142, 0.0142); g.add(body.mesh); view.scene.add(g); const sun = new T.DirectionalLight("#FFF1DC", 1.9), hemi = new T.HemisphereLight("#DCE9FF", "#8A7A86", 1.9); sun.position.set(5.5, 8, 3.6); view.scene.add(sun, hemi); kid = { body, g, jog: c.jog, rest: bd.REST, sun, hemi }; }, () => { kidMod = null; third = false; tellTools(); say("Your character didn't load. Check the Wi-Fi."); }); } }

    /* ---------- words on screen ---------- */
    function sendIt() { if (!a || G.over) return; const wait = SEND_GAP - (Date.now() - sentAt); if (sentAt && wait > 0) { say("Sent! You can send it again in " + Math.ceil(wait / 1000) + " seconds."); return; } if (B.changed(a, S().sd, stage) < 12) { say("Build a little more first, then show it."); return; } const b = B.write(a, S().sd, stage); if (b === sentB) { say("Your teacher already has this one."); return; } sentAt = Date.now(); sendNow = true; if (G.list.length) G.save(); else { sentB = b; sendNow = false; Promise.resolve(U.send({ img: b })).then((ok) => { if (ok === false) { sentB = ""; sentAt = 0; } }, () => { sentB = ""; sentAt = 0; }); } U.sfx("box"); say("Sent to your teacher, who can put it on the board.", "good"); }
    function paint() {
        if (dead) return; if (bp) bp.counted(); const s = S(), pl = s.md === "plan", nc = bp ? s.bd : pl ? (a ? held(0) : 0) : s.cr.length; set(cratesChip.val, String(nc)); { const n = cratesChip.named + ": " + nc; if (cratesChip.getAttribute("aria-label") !== n) cratesChip.setAttribute("aria-label", n); } cratesChip.classList.toggle("none", nc === 0);
        const g = R.nextGift(s); set(giftT, bp ? (s.st > 1 ? s.st + " in a row" : "") : pl ? "" : g ? g.n + " in " + (g.r - s.r) + " right" : "Every gift is yours"); giftT.hidden = pl || (!!bp && s.st < 2);
        if (pl) { const n = a && lap === s.lap ? done() : 0; set(vt, P.PLANS[s.pn].n + " " + n + " of " + s.ps); fill.style.width = (100 * n) / Math.max(1, s.ps) + "%"; } else { const p = Math.floor(100 * share()); set(vt, p >= 100 ? "The tower is lit!" : (alone ? "Your tower " : "Class tower ") + p + "%"); fill.style.width = p + "%"; }
        const team = m().tm && board && board.teams ? board.teams.find((x) => x.t === m().tm.t) : null, pos = team && team.sc > 0 ? 1 + board.teams.filter((x) => x.sc > team.sc).length : 0, sc = mySc(), key = sc + "|" + rank + "|" + (board ? board.np : 0) + "|" + pos; if (pts.dataset.k !== key) { pts.dataset.k = key; pts.textContent = ""; pts.append(icon("star"), el("b", null, String(sc))); if (m().tm) pts.append(el("small", null, m().tm.ic + " " + m().tm.nm + (pos ? ", " + U.ordinal(pos) : ""))); else if (rank && board.np > 1 && sc > 0) pts.append(el("small", null, U.ordinal(rank) + " of " + board.np)); }
        racers(); side.classList.toggle("notime", !(ST.room && ST.room.ends)); set(tmb, G.clockText()); const l = G.leftMs(); tm.classList.toggle("hot", l != null && l < 30000); hud(); drawBelt(); if (!G.asking) { drop(); if (waiting.length && signT <= 0 && view) unwrap(); }
    }
    function hud() {
        const off = G.asking || G.over || (!no3d && (!me || !view)) || !pane.hidden; foot.hidden = off; if (bp) bp.el.hidden = off; if (off) race.hidden = true; tools.hidden = off || no3d; pad.hidden = off || no3d; if (off) return; const s = S(), pl = s.md === "plan", tch = root.classList.contains("touch"), nc = s.cr ? s.cr.length : 0; openB.hidden = pl || !!bp || !nc; if (nc) set(openB.children[1], nc > 1 ? "Open crate (" + nc + ")" : "Open crate"); show.hidden = pl || no3d || alone || !!bp; ask.classList.toggle("ghosty", !pl && nc > 0); acts.hidden = !!bp; belt.hidden = pl || no3d || !!(bp && bp.hold); if (bp && bp.hold) tools.hidden = false; root.classList.toggle("solo2", pl);
        let x = ""; const id = inHand(), nm = id === WATER ? "water" : id ? BLOCKS[id].n.toLowerCase() : "", tap = tch ? "Tap" : "Click";
        if (no3d && bp) x = "This device can't draw the blueprints. Ask your teacher about sharing a Chromebook."; else if (no3d) x = "This device can't draw the island, but every right answer still raises the " + (alone ? "" : "class ") + "tower."; else if (pl) x = turning ? "" : held(0) < 1 ? "Out of blocks. A right answer brings " + R.worth(s) + " more." : s.n < 1 && done() < 6 ? tap + " the see-through blocks to fill them in. " + (tch ? "Drag to look around." : "W A S D to walk, drag to look.") : "";
        else if (bp && !tool) x = undo.length < 1 && s.n < 1 && !bp.hold && t < 14 ? (tch ? "Drag to look around. Hold on a block to take it off." : "Drag to look around. W A S D to move, Space to go up.") : ""; else if (tool) x = !corner ? tap + " one corner." : !foot2 ? tap + " the opposite corner." : (tch ? "Drag" : "Point") + " up for how tall, then " + tap.toLowerCase() + "."; else if (tipT > 0) x = tipX; else if (told.dug && !told.got) x = "Walk over the block to pick it up."; else if (undo.length < 1 && s.n < 1) x = tch ? "Tap to place " + nm + ". Hold to dig. Drag to look around." : slot === 0 ? "Hold on a block to dig it. Drag to look around." : "Click to place " + nm + ". Drag to look around. W A S D to walk."; else if (nc && s.op < 1) x = "A crate is here. Open it and pick a set of blocks."; else if (undo.length && s.n < 1 && !nc) x = "Answer a question and a crate floats down."; else if (m().build && undo.length > 1 && s.op > 0 && !told.b) x = "Today's build: " + m().build;
        set(hint, x); hint.hidden = !x;
    }

    /* ---------- every frame ---------- */
    let paintAt = 0, slow0 = 0;
    /** A foot comes down: the sound of what is under it, and dust when they run. */
    function footfall(n) { const x = Math.floor(me.x), y = Math.floor(me.y - 0.1), z = Math.floor(me.z), id = inside(x, y, z) ? a[at(x, y, z)] : 0; if (!id) return; U.sfx("step" + Y.madeOf(id), 0.85 + Math.random() * 0.3); if (n && !CALM) view.burst(me.x, me.y + 0.06, me.z, n, () => view.shade(BLOCKS[id].t[0]), { up: 1, out: 1.3, size: 0.06, life: 0.4 }); }
    function frame(ts) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(frame); if (!root.isConnected || document.hidden) { last = 0; return; } if (last && ts - last < 12) return; const raw = last ? (ts - last) / 1000 : 0, dt = Math.min(0.06, raw); last = ts; if (G.asking) return; view.pace(raw); left += dt; t += dt;
        const stop = G.paused() || G.over || !pane.hidden; if (signT > 0) { signT -= dt; if (signT <= 0) sign.hidden = true; }
        if (!stop) {
            const kx = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0) + stick.x, kz = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - stick.y, tn = (keys.has("arrowleft") ? 1 : 0) - (keys.has("arrowright") ? 1 : 0); yaw += tn * dt * 2.3; const n = Math.max(1, Math.hypot(kx, kz)), sx = Math.sin(yaw), cx = Math.cos(yaw), wx = (kx * cx - kz * sx) / n, wz = (-kx * sx - kz * cx) / n, py = me.y;
            const w = Q.wetness(me, a, life.flow.flow), push = w.at >= 0 ? life.flow.way(w.at) : null, creep = press.down && !me.fly; if (kz <= 0 || creep) running = false;
            const said = Q.step(me, a, { wx, wz, up: (press.up ? 1 : 0) - (press.down ? 1 : 0), jump: press.jump, run: running, creep, flow: life.flow.flow, push }, dt); press.jump = false; if (running && me.bump && me.on) running = false; if (said === "jump") U.sfx("jump"); else if (said === "land") { U.sfx("land"); footfall(5); } else if (said === "splash") { U.sfx("splash", 0.9 + Math.random() * 0.2); view.burst(me.x, me.y + 0.5, me.z, 16, SPRAY, { up: 4.5, out: 2.2, size: 0.09, life: 0.6 }); }
            if (me.on && me.y > py + 0.2) hop = py - me.y; hop *= Math.exp(-14 * dt); going += (Math.min(1, Math.hypot(wx, wz)) - going) * Math.min(1, dt * 10); if (me.on) { const n0 = Math.floor(stride * 2); stride += Math.hypot(wx, wz) * dt * (running ? 2 : creep ? 0.7 : 1.55); if (Math.floor(stride * 2) !== n0 && !creep && going > 0.4) footfall(running ? 2 : 0); }
            low += ((creep && me.on ? 0.22 : 0) - low) * Math.min(1, dt * 12); if (w.under !== wasUnder) { wasUnder = w.under; root.classList.toggle("under", wasUnder && !third); }
            if (me.y < -7) { home(); me.y += 9; U.sfx("boing"); say("A cloud caught you and carried you home."); }
            const d = ptr.down, ms = d ? performance.now() - d.at : 0; if (d && !d.paint && d.still) { if (d.dig || (ptr.touch && !plan)) { if (!d.on && ms > (ptr.touch ? 300 : 110)) d.on = true; } else if (inHand() !== WATER && !(bp && bp.t.type === "pts") && ms > 420 + d.n * 210) { aim = find(); d.n++; if (aim) use(d.right); } }   // held still: dig, or put down one after another
            rest -= dt; if ((d && d.on) || digKey) { aim = find(); hew(dt); } if (crk && (a[crk.i] !== crk.id || (t - crk.at > 0.3 && (crk.p -= dt * 0.6) <= 0))) crk = null;
            if (!plan && !bp) heard(life.step(dt, me)); if (tipT > 0) { tipT -= dt; if (tipT <= 0) hud(); } else if (!plan && !bp && !told.run && stride > 30 && hint.hidden) { told.run = 1; tip(root.classList.contains("touch") ? "Push the stick past its edge to run." : "Tap W twice to run. Hold Shift to creep to an edge."); }
            stepPets(dt); if (turning > 0) { turning -= dt; if (turning <= 0) { turning = 0; nextPlan(); } }
        }
        swing = Math.max(0, swing - dt * 5);
        /* the camera */
        const d = look(), ey = me.y + Q.EYE - low + hop + (me.on && going > 0.2 && !third ? Math.sin(stride * TAU) * 0.035 * going : 0); let cx = me.x, cy = ey, cz = me.z; if (third) { let far = 5.4; const sd = 0.95, bx = -d[0] * 5 + Math.cos(yaw) * sd, by = -d[1] * 5 + 0.45, bz = -d[2] * 5 - Math.sin(yaw) * sd, bn = Math.hypot(bx, by, bz), back = [bx / bn, by / bn, bz / bn], h = Q.point(a, [me.x, ey, me.z], back, far, (id) => (OPAQUE[id] ? id : 0)); if (h) far = Math.max(0.5, h.d - 0.3); cx += back[0] * far; cy += back[1] * far; cz += back[2] * far; }   // over the shoulder
        camAt = [cx, cy, cz]; const c = view.cam, f0 = CALM ? fov0 : fov0 * (running && going > 0.3 ? 1.09 : 1) * (wasUnder ? 0.94 : 1); if (Math.abs(c.fov - f0) > 0.05) { c.fov += (f0 - c.fov) * Math.min(1, dt * 9); c.updateProjectionMatrix(); } c.position.set(cx, cy, cz); c.rotation.set(pitch, yaw, 0, "YXZ");
        if (kid) { kid.g.visible = third; if (third) { const q = JSON.parse(JSON.stringify(kid.rest)); kid.jog(q, stride, me.on ? going : 0); if (!me.on) { q.lSh = [-150, 0, 20]; q.rSh = [-150, 0, -20]; } if (swing > 0) q.rSh = [-90 * swing, 0, -6]; kid.body.set(q, t); kid.g.position.set(me.x, me.y + hop, me.z); kid.g.rotation.y = yaw + Math.PI; const n = view.now; kid.sun.intensity = 0.4 + n.sun[0] * 2.4; kid.hemi.intensity = 0.5 + n.sky[1] * 2.6; } }
        /* the crate comes down */
        if (crate) { const u = crate.userData, p = crate.position, f = Math.max(0, Q.floorAt(a, p.x, p.y + 0.4, p.z, true)); u.t += dt; if (p.y > f + 0.01) { p.y = Math.max(f, p.y - Math.max(1.4, (p.y - f) * 1.25) * dt); crate.rotation.y += dt * 0.7; if (p.y <= f + 0.01) { p.y = f; U.sfx("land"); view.burst(p.x, f + 0.2, p.z, 12, [[0.9, 0.85, 0.75]], { up: 1.5, out: 2.5 }); } } else if (p.y < f) p.y = f; u.air.position.y = Math.sin(u.t * 1.6) * 0.05; u.air.rotation.z = Math.sin(u.t * 1.1) * 0.03; }
        /* what they point at */
        if (ts - slow0 > 30) { slow0 = ts; { const mid = locked || (!ptr.on && !root.classList.contains("touch")); if (cross.hidden === mid) cross.hidden = !mid; } aim = stop || (root.classList.contains("touch") && !ptr.on && !tool) ? null : find(); if (corner && foot2 && !stop) { const dir = locked || !ptr.on ? look() : rayOf(ptr.x, ptr.y), px = foot2[0] + 0.5 - cx, pz = foot2[2] + 0.5 - cz, k = (px * dir[0] + pz * dir[2]) / Math.max(1e-4, dir[0] * dir[0] + dir[2] * dir[2]); foot2[3] = clamp(Math.floor(cy + dir[1] * Math.max(0, k)), slot === 0 ? 0 : corner[1], H - 1); aim = aim || { x: foot2[0], y: foot2[1], z: foot2[2], n: [0, 1, 0], p: foot2.slice(0, 3) }; } outline(stop); }
        /* the sky follows the clock: morning when the game starts, night as it ends */
        const l = G.leftMs(), full = ST.room && ST.room.ends && m().mins ? m().mins * 60000 : longest(l); view.day(l == null ? 0.12 + 0.5 * (0.5 - 0.5 * Math.cos(left / 95)) : clamp(1 - l / full, 0.03, 1) * 0.97);
        if (bp) bp.light(view.now); if (tower && towerAt !== want()) { towerAt = want(); tower.set(P.towerAt(towerAt)); }
        if (dirty && Date.now() - dirty > 1200) save3();
        /* what lies about, the cracks, and what is in their hand */
        const m2 = crk ? other(crk.i) : -1; things.crack(crk ? boundsOf(crk.i) : null, crk ? crk.p : 0); things.crack(m2 >= 0 ? boundsOf(m2) : null, crk ? crk.p : 0, 1); things.loose(plan || bp ? null : life, land.light, t, CALM); const inh = inHand(), step2 = me.on ? going : 0;
        things.hand(plan || bp ? "" : digging() ? "dig" : inh === WATER ? (held(WATER) > 0 ? "pail1" : "pail0") : inh && held(inh) > 0 ? inh : "", { swing, bob: CALM ? [0, 0] : [Math.sin(stride * TAU * 0.5) * 0.022 * step2, -Math.abs(Math.cos(stride * TAU * 0.5)) * 0.022 * step2 + clamp(me.vy, -9, 9) * -0.004], dt, L: land.light, at: [me.x, me.y + 1.2, me.z], show: !third && !G.over, still: CALM });
        view.render(dt); if (ts - paintAt > 250) { paintAt = ts; paint(); }
    }
    let long = 0; const longest = (l) => { if (l != null && l > long) long = l; if (!G.extra.long || long > G.extra.long) G.extra.long = long; return Math.max(60000, G.extra.long || long); };
    /** How much of the tower is up: the class's, or their own in the Arcade. */
    const share = () => (alone ? clamp(S().sc / R.OWN_GOAL, 0, 1) : board && board.goal ? clamp(board.tot / board.goal, 0, 1) : 0), want = () => Math.floor(48 * share()) / 48;
    const mySc = () => { const s = S(); return s.md === "plan" && a && lap === s.lap ? s.sc - s.pd + Math.max(s.pd, Math.min(done(), s.bl)) : s.sc; };
    /** The box round the place a block would go (or the one they'd dig), and the whole box while filling. */
    function outline(stop) {
        const put = (o, b, col) => { o.visible = true; o.position.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); o.scale.set(b[3] - b[0], b[4] - b[1], b[5] - b[2]); o.material.color.set(col); }, b = stop ? null : corner ? boxOf() : null; tag.hidden = true; box.visible = box2.visible = false; if (stop || (!aim && !b)) return;
        if (b) { const e = 0.03, r = [b[0] - e, b[1] - e, b[2] - e, b[3] + 1 + e, b[4] + 1 + e, b[5] + 1 + e], w = b[3] - b[0] + 1, dd = b[5] - b[2] + 1, h = b[4] - b[1] + 1, n = bp ? 0 : boxList(b, inHand() || 0).length; put(box, r, "#F2B33D"); if (mirror) put(box2, [W - r[3], r[1], r[2], W - r[0], r[4], r[5]], "#9BE2FF"); tag.hidden = false; set(tag, w + " × " + dd + " × " + h + (bp || tool === "walls" || n !== w * dd * h ? "" : " = " + n) + (slot > 0 && !bp ? " · you have " + held(inHand()) : "")); return; }
        if (bp) { const q = bp.where(aim, digging(), inHand()), e = 0.02, x = bp.tag(aim); if (q) put(box, [q.x - e, q.y - e, q.z - e, q.x + 1 + e, q.y + 1 + e, q.z + 1 + e], digging() ? "#FFFFFF" : "#F2B33D"); if (x) { tag.hidden = false; set(tag, x); } return; }   // how tall it is, never how many it should be
        if (plan) { if (aim.on) { const e = 0.02; put(box, [aim.x - e, aim.y - e, aim.z - e, aim.x + 1 + e, aim.y + 1 + e, aim.z + 1 + e], held(0) > 0 ? "#F2B33D" : "#FF8F7A"); } return; }
        const e = 0.012, dg = digging() || (inHand() === WATER && a[at(aim.x, aim.y, aim.z)] === WATER); let r; if (dg) { const l = B.boxes(a[at(aim.x, aim.y, aim.z)]); if (!l.length) return; r = [0, 1, 2].map((i) => [aim.x, aim.y, aim.z][i] + Math.min(...l.map((q) => q[i])) / 16 - e).concat([0, 1, 2].map((i) => [aim.x, aim.y, aim.z][i] + Math.max(...l.map((q) => q[i + 3])) / 16 + e)); } else { if (!inside(...aim.p)) return; r = [aim.p[0] - e, aim.p[1] - e, aim.p[2] - e, aim.p[0] + 1 + e, aim.p[1] + 1 + e, aim.p[2] + 1 + e]; }
        put(box, r, dg ? "#FFFFFF" : held(inHand()) > 0 ? "#F2B33D" : "#FF8F7A"); if (mirror) put(box2, [W - r[3], r[1], r[2], W - r[0], r[4], r[5]], "#9BE2FF");
    }
    function size() { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; root.classList.toggle("slim", w < 760); root.classList.toggle("flat", h < 520); document.body.style.setProperty("--wkt", Math.round(root.getBoundingClientRect().top) + "px"); fov0 = w < h ? 82 : 68; if (bp) { off[0] = w >= 1700 ? 246 : w >= 760 ? (h < 520 ? 156 : 182) : 0; off[1] = w >= 760 ? 34 : -h * 0.08; } if (view) { view.cam.fov = fov0; if (bp) view.cam.setViewOffset(w, h, off[0], off[1], w, h); view.cam.updateProjectionMatrix(); } tellTools(); }
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(size) : null; if (ro) ro.observe(root);
    function onBoard(d) { board = d; if (d.kd) rank = 1 + d.kd.filter((r) => r[0] !== m().no && r[3] > mySc()).length; paint(); }
    /** A race: where everyone is, by blocks in place. */
    let raceK = ""; function racers() {
        if (!U.race || !board || !board.kd || board.kd.length < 2) return; const l = board.kd.map((r) => (r[0] === m().no ? { nm: "You", v: mySc(), me: 1 } : { nm: r[1], v: r[3] })).sort((p, q) => q.v - p.v), k = JSON.stringify(l); race.hidden = G.asking || G.over || !pane.hidden; if (k === raceK) return; raceK = k; const top = Math.max(40, l[0].v); race.textContent = "";
        l.slice(0, 6).forEach((x) => { const r = el("div", "sdracer" + (x.me ? " me" : "")), bar = el("i"), f = el("u"); f.style.width = (100 * x.v) / top + "%"; bar.append(f); r.append(el("span", null, x.nm), bar, el("b", null, String(x.v))); race.append(r); });
    }

    begin(); sound(); size(); paint();
    const flat = (why) => { no3d = true; canvas.hidden = true; root.classList.add("no3d"); G.ready(); paint(); if (why) console.warn("Cloudstead without 3D:", why); };
    Promise.all([import("./vendor/three.min.js?v=3"), import("./steadView.js?v=2"), import("./steadThings.js?v=2")]).then(async ([T, vw, th]) => {
        if (dead) return; V = vw; TH = th; art = await V.loadTiles(U.site || ""); if (dead) return;
        try { view = V.makeView(T, canvas, art); things = TH.makeThings(view); } catch (e) { flat(e); return; } view.ren.outputColorSpace = T.SRGBColorSpace; canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!dead) { cancelAnimationFrame(raf); dead2(); } });
        land = view.world({ w: W, h: H }); if (plan) { ghost = view.world({ w: W, h: H }); view.ghostly(ghost); } else { tower = view.world({ w: P.TW, h: P.TH }); tower.group.position.set(MID - P.TW / 2 - 14, -24, MID - 92); } if (bp) bp.attach(view);
        const line = () => { const p = [], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4]; p.push(u[0], -1, u[1], v[0], -1, v[1], u[0], 1, u[1], v[0], 1, v[1], u[0], -1, u[1], u[0], 1, u[1]); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p.map((x) => x / 2), 3)); const o = new T.LineSegments(g, new T.LineBasicMaterial({ color: "#F2B33D", transparent: true, opacity: 0.95 })); o.frustumCulled = false; o.renderOrder = 8; o.visible = false; view.scene.add(o); return o; }; box = line(); box2 = line(); mirrorLine = line(); mirrorLine.position.set(MID, GROUND + 6, MID); mirrorLine.scale.set(0.001, 11, 26); mirrorLine.material.color.set("#9BE2FF"); mirrorLine.material.opacity = 0.5;
        size(); if (bp) stand(""); relight(); friends(); G.ready(); paint(); raf = requestAnimationFrame(frame); focus();
    }, () => G.shade("The island didn't load.", "Check the Wi-Fi, then reload. Your blocks are saved.", btn("pbtn go", "Reload", () => location.reload())));
    const dead2 = () => G.shade("The picture stopped.", "Reload to carry on. Your island is saved.", btn("pbtn go", "Reload", () => location.reload()));
    const api = {
        el: root, view: (v) => { G.view(v); }, state: () => ({ S: S() }), debug: { G, B, get a() { return a; }, get me() { return me; }, get view() { return view; }, get aim() { return aim; }, get plan() { return plan; }, get bp() { return bp; }, stand, bpreset() { begin(); relight(); stand(""); paint(); }, get life() { return life; }, get things() { return things; }, get mine() { return crk; }, held, hew, toss, undoOne, frame, planned, lay, putAll, use, take, find, pick, set(o) { if ("yaw" in o) yaw = o.yaw; if ("pitch" in o) pitch = o.pitch; if ("x" in o) { me.x = o.x; me.y = o.y; me.z = o.z; me.vy = 0; } if ("fly" in o) me.fly = o.fly; if ("third" in o) setThird(o.third); }, relight: changedNow, now: () => ({ running, told, under: wasUnder, slot, bar, tool, mirror, corner, foot2, stage, yaw, pitch, crate: crate && crate.position.toArray(), pets: pets.length, waiting: waiting.length }) },
        stop() { if (dead) return; save3(); if (a && S().md === "free" && B.changed(a, S().sd, stage)) mineNow = B.write(a, S().sd, stage); dead = true; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (document.pointerLockElement === canvas) document.exitPointerLock(); document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", offKey); window.removeEventListener("blur", onBlur); document.removeEventListener("pointerlockchange", onLock); G.stop(); if (bp) bp.stop(); if (things) things.stop(); if (view) view.stop(); root.remove(); },
    };
    if (LAB) root.stead = api; return api;
}
