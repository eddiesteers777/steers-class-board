// The page on top: the teacher's Remote (the real js/arenaLive.js), 27 made-up classmates playing by the real rules, and the switch between the student's screen and the board.
import * as AL from "../../../js/arenaLive.js"; import * as W from "../../../js/wickCore.js"; import * as MA from "../../../js/mastCore.js"; import * as VC from "../../../js/coveCore.js"; import { keeper } from "../cove-bot.js"; import { NEED } from "../../../js/mastRoute.js"; import * as Buddy from "../../../js/buddy.js?v=3"; import { makeRoomsRt } from "../../../js/roomsRt.js?v=4"; import { count, local, me } from "./db.js"; import QS from "./questions.js";
const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), N = +(Q.get("n") || 27), MINS = +(Q.get("mins") || 10), RATE = +(Q.get("rate") || 1), SOLO = Q.has("count");   // ?count: no screens, a whole class of made-up students, to count the saves
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, NAMES = "Riley,Maya,Kai,Jordan,Noah,Ella,Ava,Liam,Zoe,Leo,Sofia,Nora,Owen,Mia,Eli,Ivy,Theo,Ruby,Jack,Luna,Sam,Aria,Cole,Jade,Finn,Tess,Max,Nina".split(",");
const fs = { uid: () => "teacher", watch: (p, next) => local.sub("fs/" + p, "value", (x) => next({ exists: x.v != null, data: x.v, pending: false })), save: async (p, v) => { count.fs = (count.fs || 0) + 1; await local.write({ ["fs/" + p]: v }, "teacher"); }, get: async () => null, many: async () => {}, clear: async () => {}, del: async () => {} };
const RT = makeRoomsRt(fs), A = { S: { period: "1st" }, signedIn: () => true, mode: () => "", store: () => Object.assign({ rooms: fs }, fs), rosters: () => ({ "1st": NAMES }), redraw() {}, header: () => el("div") };
const panel = $("panel"), ui = { hero: (p, s, l, o) => { const h = el("div"); h.append(el("b", null, l + " " + (o.title || "") + " " + (o.right || ""))); if (o.main) h.append(o.main); p.append(h); }, sec: (t) => el("p", null, t), hd: (t) => el("p", null, t), seg: (o, v, fn) => { const r = el("div"); o.forEach(([k, t]) => { const b = el("button", null, t); b.dataset.k = k; b.onclick = () => { fn(k); draw(); }; r.append(b); }); return r; }, chips: (o, v, fn) => ui.seg(o.map((x) => [x[0], x[1]]), v, (k) => fn(+k)), check: () => el("i"), ctlBtn: (c, i, l, fn) => { const b = el("button", c, l); b.onclick = fn; return b; }, dock: (p, b) => p.append(b), qrSvg: () => el("i"), joinUrl: () => "your site/join" };
const draw = () => { panel.textContent = ""; AL.arenaPanel(panel); };
AL.mountArena({ A: () => A, RT: () => RT, rtOk: () => true, page: "remote", isRemote: () => true, vaultOn: () => false, redrawPanel: draw, ui, lengths: [[5, "5"], [10, "10"], [15, "15"], [20, "20"]], setPicker: () => true, setMeta: () => ({ id: "x", title: "Mixed review" }), setQuestions: async () => ({ set: { title: "Mixed review" }, qs: QS }), keepSet() {}, fbOff() {}, anySpeed: RATE > 1 });   // anySpeed: a sped-up class answers faster than anyone could
AL.syncArena(); setInterval(() => AL.tickArena(), 250);
const press = (t) => { const b = [...panel.querySelectorAll("button")].find((x) => x.textContent.includes(t)); if (b) b.click(); return !!b; }, until = async (f, ms = 15000) => { const t = Date.now(); for (;;) { const v = f(); if (v) return v; if (Date.now() - t > ms) throw new Error("waited too long: " + f); await new Promise((r) => setTimeout(r, 60)); } }, sleep = (ms) => new Promise((r) => setTimeout(r, ms / RATE));
let FMT = Q.get("fmt") || "Free-for-All", CODE = "", bots = [], alive = 0, players = 0, started = false;
/** One classmate: answers, walks, gathers, drops off and buys at a believable pace. Saves only at drop-offs, as a real one does. */
async function bot(i, run) {
  const id = "kid" + i, acc = 0.52 + 0.43 * (((i * 7) % 27) / 26), qt = 9 + 17 * (((i * 11) % 27) / 26), FAR = [560, 800, 900, 950]; let r = i * 91 + 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  await local.write({ ["rooms/" + CODE + "/p/" + id + "/ni"]: i, ["rooms/" + CODE + "/p/" + id + "/at"]: Date.now() }, id); await until(() => started || alive !== run, 1e9); if (alive !== run) return;
  let s = null; const stop = local.sub("rooms/" + CODE + "/s/" + id, "value", (x) => { if (x.v && !s) { const v = JSON.parse(x.v.j); if (v.wk) s = v.wk; } }); await until(() => s, 30000); stop(); let list = []; const on = () => alive === run && !over(), sent = [];
  const save = async () => { if (!list.length) return; const p = W.pack(s.en - list.length, list), up = { ["rooms/" + CODE + "/p/" + id + "/tl"]: p }; if (!sent.length) up["rooms/" + CODE + "/p/" + id + "/lk"] = Buddy.seedLook("kid" + i * 7); sent.push(s.en); list = []; await local.write(up, id); }, hap = (e) => { const x = W.apply(s, e, QS); if (x) list.push(e); return x; };
  let lastSave = Date.now(), miss = 0; await sleep(2000 + rnd() * 5000);
  while (on()) {
    while (s.sp < W.has(s, "p") && on()) { await sleep(1000 * qt * (0.6 + 0.8 * rnd())); if (!on()) break; const q = W.nowQ(s), ok = rnd() < acc; hap(["a", q, ok ? String(QS[q].a) : "zz"]); if (!ok) { miss = (miss + 1) % 2; await sleep(miss ? 4000 : 16000); } else miss = 0; if (Date.now() - lastSave > 90000 / RATE) { await save(); lastSave = Date.now(); } }
    const z = W.level(s, "l") - 1, sp = W.has(s, "b"); await sleep((1150 * FAR[z]) / sp); let n = Math.min(s.sp, W.room(s)); while (n-- > 0 && on()) { await sleep(95000 / sp + 250); hap(["g", z, 1]); } await sleep((1150 * FAR[z]) / sp); if (!on()) break; hap(["d"]); await save(); lastSave = Date.now(); for (const k of ["l", "j", "p", "b", "l"]) if (W.canBuy(s, k)) { hap(["b", k]); await sleep(1500); }
  }
  if (alive === run) { hap(["d"]); await new Promise((q) => setTimeout(q, Math.random() * 1500)); await save(); }
}
/** One classmate climbing Crow's Nest: a few questions, then a few jumps, up a deck at a time; saves the way a real one does. */
async function climber(i, run) {
  const id = "kid" + i, acc = 0.52 + 0.43 * (((i * 7) % 27) / 26), qt = 10 + 15 * (((i * 11) % 27) / 26), waste = 1.35 + 0.8 * (((i * 5) % 27) / 26); let r = i * 91 + 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, at = "rooms/" + CODE + "/p/" + id;
  await local.write({ [at + "/ni"]: i, [at + "/at"]: Date.now() }, id); await until(() => started || alive !== run, 1e9); if (alive !== run) return;
  let s = null; const stop = local.sub("rooms/" + CODE + "/s/" + id, "value", (x) => { if (x.v && !s) { const v = JSON.parse(x.v.j); if (v.wk) s = v.wk; } }); await until(() => s, 30000); stop(); let list = [], first = true, last = 0, miss = 0; const on = () => alive === run && !over(), began = Date.now();
  const save = async () => { if (!list.length) return; const up = { [at + "/tl"]: MA.pack(s.en - list.length, list) }; if (first) up[at + "/lk"] = Buddy.seedLook("kid" + i * 7); first = false; list = []; last = Date.now(); await local.write(up, id); }, hap = (e) => { const x = MA.apply(s, e, QS); if (x) list.push(e); return x; };
  await sleep(1000 + rnd() * 4000);
  while (on()) {
    const z = s.z, all = Math.ceil((NEED[z + 1] - NEED[z]) * waste * (0.8 + 0.4 * rnd())); let done = 0;
    while (done < all && on()) {
      while (s.jp < 5 && on()) { await sleep(1000 * qt * (0.6 + 0.8 * rnd())); if (!on()) break; const q = MA.nowQ(s), ok = rnd() < acc; hap(["a", q, ok ? String(QS[q].a) : "zz"]); if (!ok) { miss = (miss + 1) % 2; await sleep(1000 * (miss ? MA.LOOK_S : MA.COOL_S)); } else miss = 0; if (Date.now() - Math.max(last, began) > 90000 / RATE) await save(); }
      const n = Math.min(s.jp, all - done); await sleep(n * 1500 + 1000); if (!on()) break; done += n; hap(["m", n, done >= all ? (z + 1) * 100 : Math.max(s.hi, z * 100 + Math.min(92, Math.floor((done / all) * 92)))]);
    }
    if (!on()) break; if (rnd() < 0.5) hap(["p", s.z * 3 - 1]); if (s.hi === MA.TOP) { await sleep(3000); hap(["t"]); await sleep(3000); } const wait = 15000 / RATE - (Date.now() - last); if (wait > 0) await new Promise((q) => setTimeout(q, wait)); await save();
  }
  if (alive === run) { await new Promise((q) => setTimeout(q, Math.random() * 1500)); await save(); }
}
/** One classmate keeping a cove (tools/arena/cove-bot.js); saves the way a real page does. */
async function guard(i, run) {
  const id = "kid" + i, at = "rooms/" + CODE + "/p/" + id; let r = i * 91 + 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  await local.write({ [at + "/ni"]: i, [at + "/at"]: Date.now() }, id); await until(() => started || alive !== run, 1e9); if (alive !== run) return;
  let s = null, no = 0; const stop = local.sub("rooms/" + CODE + "/s/" + id, "value", (x) => { if (x.v && !s) { const v = JSON.parse(x.v.j); if (v.wk) { no = v.no; s = v.wk; } } }); await until(() => s, 30000); stop(); let list = [], first = true, last = Date.now(), held = 0; const duel = room().fmt === "duel", on = () => alive === run && !over();
  const save = async (big) => { if (!list.length) return; if (!big && !duel && ++held % 2) return; const wait = big && duel ? 0 : 15000 / RATE - (Date.now() - last); if (wait > 0) await new Promise((q) => setTimeout(q, wait)); const up = { [at + "/tl"]: VC.pack(s.en - list.length, list) }; if (first) up[at + "/lk"] = Buddy.seedLook("kid" + i * 7); first = false; list = []; last = Date.now(); await local.write(up, id); };
  await sleep(1000 + rnd() * 4000);
  await keeper({ s, qs: QS, acc: 0.5 + 0.43 * (((i * 7) % 27) / 26), qt: 11 + 15 * (((i * 11) % 27) / 26), more: i % 3 ? 1 : 2, wise: 0.5 + 0.5 * (((i * 5) % 27) / 26), rnd, hap: (e) => { const x = VC.apply(s, e, QS); if (x) list.push(e); return x; }, on, left: () => { const x = room(); return ((x.ends || 0) - Date.now()) / 1000 * RATE; }, sleep, save,
    first: async (j) => { if (!duel) return false; const x = scene(), pair = ((x.pairs || []).find((l) => l.includes(no)) || []).filter((n) => n !== no), me = VC.readBig(s.lb); return pair.every((n) => { const b = VC.readBig(((x.kd || []).find((k) => k[0] === n) || [])[5]); return !b || b.j !== j || !b.ok || b.ds > me.ds; }); } });
  if (alive === run && list.length) { await new Promise((q) => setTimeout(q, Math.random() * 1500)); held = 1; await save(true); }
}
const scene = () => { try { return JSON.parse(D.v.j); } catch (e) { return {}; } };   // what the board shows, and the short row for everyone
const room = () => { try { return JSON.parse(D.d.j); } catch (e) { return null; } }, D = {}, over = () => { const r = room(); return !!r && ((r.ends && r.ends <= Date.now()) || r.status === "done"); };
async function open(lit) {
  alive = Date.now(); const run = alive; started = false; players = 0; Object.assign(count, { saves: 0, by: {}, out: 0, max: 0, fs: 0, log: [] }); $("again").disabled = true;
  if (CODE) { press("Close the room"); await sleep(50); press("Tap again"); await until(() => !AL.arenaOn()).catch(() => {}); } await until(() => { draw(); return press({ mast: "Crow's Nest", cove: "Countdown Cove" }[__GAME__] || "Wickwood"); }); press(FMT); const m = [...panel.querySelectorAll("button")].find((b) => b.dataset.k === String(MINS)); if (m) m.click(); press("Open the room"); await until(() => room() || find()); const base = count.saves;
  function find() { return false; }
  if (!SOLO) frames(); for (let i = SOLO ? 0 : 1; i <= N; i++) ({ mast: climber, cove: guard }[__GAME__] || bot)(i, run).catch((e) => console.error("bot", e)); if (!Q.has("hold")) begin(run, base);
}
async function begin(run) { if (!SOLO) await until(() => joined("me"), 60000).catch(() => {}); await until(() => AL.arenaStageSig() && names() >= N, 20000).catch(() => {}); if (alive !== run) return; count.start = count.saves; press("Start the game"); await until(() => room().status === "play"); started = true; $("again").disabled = false; }
let P = {}; const joined = (id) => !!P[id], names = () => Object.keys(P).length;
local.sub("fs/games/arena", "value", (x) => { const v = x.v; if (v && v.code && v.code !== CODE) { CODE = v.code; if (D.un) D.un(); if (D.un2) D.un2(); D.d = null; P = {}; D.un = local.sub("rooms/" + CODE + "/d", "value", (y) => { D.d = y.v; }); if (D.un3) D.un3(); D.v = null; D.un3 = local.sub("rooms/" + CODE + "/v", "value", (y) => { D.v = y.v; }); D.un2 = local.sub("rooms/" + CODE + "/roster", "value", (y) => { P = y.v || {}; }); } });
function frames() { ["student", "board"].forEach((k) => { const o = $(k), f = document.createElement("iframe"); f.id = k; f.title = k === "student" ? "A student's Chromebook" : "The board"; if (Q.has("box")) f.setAttribute("sandbox", "allow-scripts allow-forms"); f.src = (window.__AT__ || "") + k + ".html" + "#" + CODE; f.allow = "autoplay; fullscreen"; o.replaceWith(f); }); show(cur); }
let cur = Q.get("view") || "student"; function show(k) { cur = k; document.body.dataset.v = k; ["student", "board", "arcade", "hall"].filter($).forEach((x) => { $(x).classList.toggle("on", x === k); $("t-" + x).setAttribute("aria-pressed", String(x === k)); }); if ($("hall")) hall(k === "hall"); if ($(k).contentWindow) try { $(k).focus(); } catch (e) { /* ok */ } }
/** The real Student hub with its 3D hall (hall.html, packed apart): there only while you look at it. */
function hall(on) { const h = $("hall"); if (!on) h.textContent = ""; else if (!h.firstChild) { const f = document.createElement("iframe"); f.title = "The Arcade hall"; f.allow = "autoplay; fullscreen"; f.src = "hall.html"; h.append(f); } }
if ($("t-hall")) $("t-hall").onclick = () => show("hall");
$("t-student").onclick = () => show("student"); $("t-board").onclick = () => show("board"); if ($("t-arcade")) { $("t-arcade").onclick = () => show("arcade"); import("./arcade.js"); } $("again").onclick = () => open(); if ($("duels")) { const say = () => $("duels").setAttribute("aria-pressed", String(FMT === "1v1")); $("duels").onclick = () => { FMT = FMT === "1v1" ? "Free-for-All" : "1v1"; say(); open(); if (cur === "arcade") show("student"); }; say(); }
setInterval(() => { const mine = count.by.me || 0, all = count.saves; $("saves").textContent = all.toLocaleString(); $("mine").textContent = String(mine); }, 400);
window.WK = { frames, answers: () => QS.map((q) => q.a), count, room, press, begin: () => begin(alive), local, code: () => CODE, names, kids: () => alive, scene, state: () => ({ n: names(), started, over: over() }) };
if (Q.has("drive") && __GAME__ === "cove") import("./drive.js").then((d) => d.drive(() => document.getElementById("student"), +Q.get("drive") || 99, +Q.get("miss") || 0)); if (Q.has("3d")) try { localStorage.setItem("anchor-3d", "force"); location.replace("hub.html?demo&preview&view=arcade"); } catch (e) { /* ok */ }   // ?3d: the hub with the hall on, even with no fast graphics
if (Q.has("bare")) document.querySelector("header").style.display = "none";   // ?bare: the screen alone, for pictures
{ const st = document.createElement("style"), size = () => { const m = /^#(\d+)x(\d+)$/.exec(location.hash); st.textContent = m ? "main{overflow:auto}main>*{width:" + m[1] + "px!important;height:" + m[2] + "px!important;right:auto!important;bottom:auto!important}" : ""; }; document.head.append(st); addEventListener("hashchange", size); size(); }   // #390x844: a phone's size
if (Q.has("drive")) setInterval(() => { document.title = JSON.stringify(window.__drive || {}).slice(0, 700); }, 1000);
window.__uid = undefined; me.who = "teacher"; open();
