/* ==========================================
   Anchor Board — the Class boss panel on the teacher's board (Dec 16, 2026; Eddie, phase 2 of the Student hub game).

   The period's boss this week, drawn with the same character code as the students' own characters (js/buddy.js, with
   its boss parts: horns, glowing eyes, fangs), a health bar that drains, and a feed of names and hits (never ranks).
   Every right Fact Blitz answer in the Student hub is one hit; the hub server saves them to boss/{period}
   (functions-hub/core.js bossHit). New hits play here as they arrive: the boss flinches and flashes, the panel shakes,
   damage numbers float up with the student's name, sparks fly, and a hit sound plays. Half its HP gone: it gets
   angry and roars. A fifth left: last stand. Beaten: it goes down, a victory tune plays and confetti falls.

   Sounds are made in the browser with ZzFX (js/vendor/zzfx.js, MIT, Frank Force): no sound files to load. They play
   only on the screen that plays the board's sound, with the panel's own speaker switch on.

   The teacher picks the boss's HP for the period here (settings/boss). Teacher boss (Dec 17, Eddie: a boss that looks
   like him): the teacher can turn on a boss dressed as themselves, in a jacket and tie, with the look picked here
   (skin, hair, glasses, jacket, tie, name). It comes first in the rotation. Nobody's look is built in.
   Reads: the boss doc and settings/boss, both live. Writes: only when the teacher changes the boss setup.

   Start together (Dec 17, Eddie: phase 4). The teacher taps Class game, picks a Fact Blitz set and opens the lobby.
   Students tap Join in their Student hub Arcade and their names pop up here. Start gives everyone the same 10 second
   countdown (on the board too), then a one-minute run starts on every Chromebook at once; each run saves when it ends,
   so the hits land on the boss together. One small document: settings/go-{period} (js/togetherCore.js). The teacher
   writes it three times a game (open, start, close); the hub server adds each name once.
========================================== */
import * as BD from "./buddy.js?v=3";
import { bossNow, bossHpFor, bossOf, teacherBoss, TEACHER_LOOK, TIES, cleanName, phaseOf, daysLeft, suggestHp, HP_CHOICES, dayUTC, weekOf, fmt } from "./bossCore.js?v=2";
import { perKey } from "./profileCore.js?v=2";
import { tgState, TG } from "./togetherCore.js?v=1";
import { SETS as FB_SETS } from "./factCore.js?v=3";

const SOUND_KEY = "anchor:bossSound";
const reduce = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const ICON = {
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    on: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    off: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    gear: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.4 5-1.8-.3a6.9 6.9 0 0 1-.6 1.5l1.1 1.5-1.8 1.8-1.5-1.1a6.9 6.9 0 0 1-1.5.6l-.3 1.8h-2.6l-.3-1.8a6.9 6.9 0 0 1-1.5-.6l-1.5 1.1-1.8-1.8 1.1-1.5a6.9 6.9 0 0 1-.6-1.5l-1.8-.3v-2.6l1.8-.3c.1-.5.3-1 .6-1.5L4.9 7.1l1.8-1.8 1.5 1.1c.5-.3 1-.5 1.5-.6l.3-1.8h2.6l.3 1.8c.5.1 1 .3 1.5.6l1.5-1.1 1.8 1.8-1.1 1.5c.3.5.5 1 .6 1.5l1.8.3z"/>',
    heart: '<path d="M12 21s-7.5-4.6-9.5-9.3C1 8 3.4 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 6 3.5 4.5 7.2C19.5 16.4 12 21 12 21z"/>',
    crown: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
};
const icon = (k, cls) => '<svg class="' + (cls || "bp-ic") + '" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + ICON[k] + "</svg>";
const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/* ---------- sound (ZzFX, made on first use) ---------- */
let ZP = null;
const zz = () => ZP || (ZP = import("./vendor/zzfx.js?v=1").catch(() => null));
const SFX = {
    hit: [1.1, 0.05, 190, 0, 0.02, 0.12, 4, 2, -3, , , , , 1.4, , 0.1, , 0.7, 0.04],
    big: [1.4, 0.05, 95, 0, 0.05, 0.3, 3, 2.5, -2, , , , , 2, , 0.3, , 0.6, 0.08],
    roar: [1.5, 0.1, 68, 0.05, 0.45, 0.5, 1, 2.2, -0.4, , , , , 1.6, 14, 0.25, 0.08, 0.8, 0.2, 0.3],
    heal: [0.5, 0, 520, 0.05, 0.2, 0.35, 0, 1, 5, , , , 0.06, , , , , 0.8],
    tick: [0.5, 0, 660, , 0.01, 0.08, 1, 1.5],
    go: [0.9, 0, 880, 0.01, 0.1, 0.4, 1, 1.8, , , 440, 0.08],
};
function soundOk() { try { return localStorage.getItem(SOUND_KEY) !== "0"; } catch { return true; } }
function play(name) {
    if (!P.api || !P.api.plays() || !soundOk()) return;
    zz().then((m) => {
        if (!m) return;
        try {
            const ac = m.ZZFX.audioContext; if (ac.state === "suspended") ac.resume();
            if (name === "win") [0, 4, 7, 12, 7, 12].forEach((s, i) => setTimeout(() => m.zzfx(...[0.6, 0, m.ZZFX.getNote(s, 523.25), 0.01, i === 5 ? 0.35 : 0.09, 0.2, 1, 1.4, , , , , , , , , , 0.7]), i * 130));
            else m.zzfx(...SFX[name]);
        } catch { /* no audio here */ }
    });
}
// A browser starts audio only after a tap: wake it on the first tap anywhere on the page.
let woke = false;
function wakeAudio() { if (woke || typeof document === "undefined") return; woke = true; document.addEventListener("pointerdown", () => zz().then((m) => { try { if (m && m.ZZFX._ac && m.ZZFX._ac.state === "suspended") m.ZZFX._ac.resume(); } catch { /* fine */ } }), { passive: true }); }

/* ---------- the panel (one per page: a board shows one period) ---------- */
const TG_SET_KEY = "anchor:tgSet";
const P = { tg: null, unTg: null, tgPick: false, tgSig: "", tgSt: "none", tgTimer: 0, tgBusy: false, tgLast: -1, down: false, root: null, api: null, per: "", un: null, unCfg: null, doc: null, docIn: false, cfg: null, cfgIn: false, seen: -1, lv: 0, phase: "", shown: null, open: false, timer: 0, svg: null, sig: "" };

/** Show the Class boss in a board panel body. api: { store(), plays(), edit(), roster(per) }. */
export function mountBoss(body, api, per) {
    P.api = api; styleOnce(); wakeAudio();
    if (!P.root) build();
    if (per !== P.per) watchPer(per);
    if (!P.unCfg && api.store()) P.unCfg = api.store().watch("settings/boss", (s) => { if (s.pending) return; P.cfg = s.exists ? s.data : null; P.cfgIn = true; draw(); }, () => { P.cfgIn = true; draw(); });
    body.appendChild(P.root);
    draw();
    if (!P.timer) P.timer = setInterval(idle, 1000);
}

function watchPer(per) {
    if (P.un) { try { P.un(); } catch { /* gone */ } }
    P.per = per; P.doc = null; P.docIn = false; P.seen = -1; P.lv = 0; P.down = false; P.phase = ""; P.shown = null; P.queue = 0; P.sig = "";
    const st = P.api.store();
    P.un = st ? st.watch("boss/" + perKey(per), (s) => { if (s.pending) return; P.doc = s.exists ? s.data : null; P.docIn = true; draw(); }, () => { P.docIn = true; draw(); }) : null;
    if (P.unTg) { try { P.unTg(); } catch { /* gone */ } }
    P.tg = null; P.tgPick = false; P.tgSig = ""; P.tgSt = "none";
    P.unTg = st ? st.watch(tgPath(), (s) => { P.tg = s.exists ? s.data : null; P.tgSig = ""; draw(); }, () => {}) : null;
}

function build() {
    const r = mk("div", "bp"); r.innerHTML =
        '<div class="bp-top"><div class="bp-name"></div><div class="bp-days"></div></div>'
        + '<div class="bp-stage"><div class="bp-aura"></div><i class="bp-ring"></i><i class="bp-ring"></i><div class="bp-math" hidden aria-hidden="true">' + ["π", "√x", "x²", "÷", "∑", "=", "½", "∞"].map((t, i) => '<i style="--i:' + i + '">' + t + "</i>").join("") + '</div><div class="bp-who"></div><div class="bp-fx"></div><div class="bp-banner" hidden></div><div class="bp-count" hidden aria-live="assertive"></div></div>'
        + '<div class="bp-bar" role="meter" aria-label="Boss health"><div class="bp-ghost"></div><div class="bp-fill"></div><div class="bp-hp"></div></div>'
        + '<div class="bp-tg" hidden></div>'
        + '<div class="bp-heal" hidden></div>'
        + '<ol class="bp-feed" aria-label="Latest hits"></ol>'
        + '<div class="bp-ctl"><button type="button" class="bp-btn bp-snd"></button><button type="button" class="bp-btn bp-game" aria-expanded="false">' + icon("bolt") + "<span>Class game</span></button>" + '<button type="button" class="bp-btn bp-gear" aria-expanded="false">' + icon("gear") + "<span>Boss setup</span></button></div>"
        + '<div class="bp-set" hidden></div>'
        + '<div class="bp-none" hidden></div>';
    P.root = r;
    r.querySelector(".bp-snd").onclick = () => { try { localStorage.setItem(SOUND_KEY, soundOk() ? "0" : "1"); } catch { /* fine */ } if (soundOk()) play("hit"); draw(); };
    r.querySelector(".bp-gear").onclick = () => { P.open = !P.open; P.tgPick = false; draw(); };
    r.querySelector(".bp-game").onclick = () => { if (tgNow().st !== "none") return; P.tgPick = !P.tgPick; P.open = false; P.tgSig = ""; draw(); };
}

const q = (s) => P.root.querySelector(s);
function hpNow() { return bossHpFor(P.cfg, P.per); }
// settings/boss is saved whole (hp for each period and the teacher boss), so one change never drops the other.
function saveCfg(next, close) {
    const st = P.api.store(); if (!st) return;
    const c = { hp: next.hp || {}, at: Date.now() }; if (next.me) c.me = next.me;
    P.cfg = c; if (close) P.open = false; draw();
    st.save("settings/boss", c);
}
function setHp(n) {
    const hp = Object.assign({}, (P.cfg && P.cfg.hp && typeof P.cfg.hp === "object") ? P.cfg.hp : {});
    if (n) hp[P.per] = n; else delete hp[P.per];
    saveCfg({ hp, me: P.cfg && P.cfg.me }, true);
}
/** The teacher boss's saved setup, with the starting look for anything not picked yet. */
function meNow() {
    const m = P.cfg && P.cfg.me && typeof P.cfg.me === "object" ? P.cfg.me : {};
    return { on: !!m.on, lk: typeof m.lk === "string" && m.lk.length === 30 ? m.lk : TEACHER_LOOK, tie: Math.floor(+m.tie) || 0, nm: cleanName(m.nm) };
}
function setMe(ch) {
    const me = Object.assign(meNow(), ch);
    const out = { on: me.on ? 1 : 0, lk: me.lk, tie: me.tie }; if (me.nm) out.nm = me.nm;
    saveCfg({ hp: P.cfg && P.cfg.hp, me: out }, false);
}
// The pieces the teacher picks for their boss: [look key, label, [[value, name]], swatches?]. The jacket stays on.
const ME_ROWS = [
    ["s", "Skin", BD.SKINS.map((c, i) => [i, "Tone " + (i + 1), c])],
    ["h", "Hair", [[0, "Short"], [7, "Swoop"], [5, "Buzz"], [2, "Curly"], [1, "Spiky"], [3, "Long"], [9, "None"]]],
    ["c", "Hair color", BD.HAIR_COLORS.slice(0, 7).map(([c, n], i) => [i, n, c])],
    ["g", "Glasses", [[0, "None"], [2, "Round"], [1, "Shades"]]],
    ["u", "Jacket", [0, 8, 4, 3, 5, 1, 9].map((i) => [i, BD.COLORS[i][1], BD.COLORS[i][0]])],
    ["tie", "Tie", TIES.map((c, i) => [i, "Tie " + (i + 1), c])],
];
function meSection(set) {
    const me = meNow(), o = BD.parse(me.lk), box = mk("div", "bp-me");
    const hd = mk("div", "bp-mehd"); hd.appendChild(mk("p", "bp-sethd", "Teacher boss"));
    const sw = mk("button", "bp-chip", me.on ? "On" : "Off"); sw.type = "button"; sw.setAttribute("aria-pressed", String(me.on));
    sw.title = me.on ? "Turn off the boss that looks like you" : "Add a boss that looks like you. It comes first, then the others."; sw.onclick = () => setMe({ on: !me.on });
    hd.appendChild(sw); box.appendChild(hd);
    if (!me.on) { box.appendChild(mk("p", "bp-tip", "Add a boss dressed as you, in a jacket and tie. You pick the look.")); set.appendChild(box); return; }
    const t = teacherBoss({ me: { on: 1, lk: me.lk, tie: me.tie, nm: me.nm } }), body = mk("div", "bp-mebody");
    const pv = mk("div", "bp-mepv"); pv.innerHTML = BD.svg(t.lk, { size: 120, boss: t.boss }); body.appendChild(pv);
    const rows = mk("div", "bp-merows");
    ME_ROWS.forEach(([k, label, list]) => {
        const row = mk("div", "bp-merow"); row.appendChild(mk("span", "bp-mel", label));
        const chips = mk("div", "bp-chips bp-mechips"), cur = k === "tie" ? me.tie : o[k];
        list.forEach(([v, nm, col]) => {
            const c = mk("button", col ? "bp-sw" : "bp-chip", col ? null : nm); c.type = "button"; c.setAttribute("aria-pressed", String(v === cur));
            if (col) { c.style.background = col; c.setAttribute("aria-label", label + ": " + nm); c.title = nm; }
            c.onclick = () => { if (k === "tie") setMe({ tie: v }); else { const n = Object.assign({}, o, { [k]: v, t: 4 }); setMe({ lk: BD.stringify(n) }); } };
            chips.appendChild(c);
        });
        row.appendChild(chips); rows.appendChild(row);
    });
    const nrow = mk("label", "bp-merow"); nrow.appendChild(mk("span", "bp-mel", "Name"));
    const inp = mk("input", "bp-mename"); inp.type = "text"; inp.maxLength = 24; inp.placeholder = "The Teacher"; inp.value = me.nm;
    inp.onchange = () => setMe({ nm: cleanName(inp.value) }); inp.onkeydown = (e) => { if (e.key === "Enter") inp.blur(); };
    nrow.appendChild(inp); rows.appendChild(nrow);
    body.appendChild(rows); box.appendChild(body); set.appendChild(box);
}

function draw() {
    if (!P.root) return;
    const hp = hpNow(), day = dayUTC(clock()), wk = weekOf(day), b = bossNow(P.doc, hp, wk), edit = P.api.edit();
    const none = q(".bp-none"), set = q(".bp-set");
    // HP picker (the teacher's screens only)
    q(".bp-ctl").hidden = !edit && !P.api.plays();
    q(".bp-gear").hidden = !edit; q(".bp-gear").setAttribute("aria-expanded", String(P.open));
    const snd = q(".bp-snd"); snd.hidden = !P.api.plays(); snd.innerHTML = icon(soundOk() ? "on" : "off") + "<span>" + (soundOk() ? "Sound on" : "Sound off") + "</span>"; snd.setAttribute("aria-pressed", String(soundOk()));
    set.hidden = !(edit && (P.open || (!hp && P.cfgIn)));
    if (!set.hidden) {
        set.innerHTML = ""; set.appendChild(mk("p", "bp-sethd", "Boss HP for " + P.per + " period"));
        const row = mk("div", "bp-chips"), n = P.api.roster(P.per), sug = n ? suggestHp(n) : 0;
        const opts = HP_CHOICES.slice(); if (sug && !opts.includes(sug)) opts.push(sug); if (hp && !opts.includes(hp)) opts.push(hp); opts.sort((a, b) => a - b);
        opts.forEach((v) => { const c = mk("button", "bp-chip", fmt(v)); c.type = "button"; c.setAttribute("aria-pressed", String(v === hp)); if (v === sug) c.title = "About " + fmt(100) + " for each of the " + n + " students"; c.onclick = () => setHp(v); row.appendChild(c); });
        if (hp) { const off = mk("button", "bp-chip bp-off", "No boss"); off.type = "button"; off.onclick = () => setHp(0); row.appendChild(off); }
        set.appendChild(row);
        if (sug) set.appendChild(mk("p", "bp-tip", "Suggested: " + fmt(sug) + " (about 100 a student). Each right Fact Blitz answer is 1 hit."));
        if (P.open) meSection(set);
    }
    const fight = !!b;
    // While the teacher has Boss setup open, the setup takes the panel's place (its own small picture shows the look).
    const setting = edit && P.open;
    ["bp-top", "bp-stage", "bp-bar", "bp-feed"].forEach((c) => { q("." + c).hidden = !fight || (setting && c !== "bp-top"); });
    none.hidden = fight || (!P.cfgIn);
    // Start together: the class game takes the feed's place (or the "no boss" note's) while it is on
    const tgOn = tgDraw(setting);
    if (tgOn) { q(".bp-feed").hidden = true; none.hidden = true; }
    if (!fight) {
        if (tgOn) { q(".bp-heal").hidden = true; return; }
        none.innerHTML = icon("bolt", "bp-big") + "<p class=\"bp-nonehd\">No class boss for " + P.per + " period</p><p class=\"bp-tip\">" + (edit ? "Pick its HP below to start one this week." : "Turn it on from the Remote: Class boss, Boss HP.") + "</p>";
        q(".bp-heal").hidden = true; return;
    }
    const who = bossOf(b.lv, P.cfg), left = b.max - b.dmg, phase = phaseOf(b), dl = daysLeft(b.w, day);
    // the boss itself: redrawn only when a new boss comes
    const look = who.lk + (who.boss.tie || "");
    if (P.lv !== b.lv || P.down !== !!b.down || P.look !== look || !P.svg || !P.svg.isConnected) {
        P.lv = b.lv; P.down = !!b.down; P.look = look; const w = q(".bp-who"); w.innerHTML = BD.svg(who.lk, { size: 260, boss: who.boss }); w.classList.toggle("bp-tall", !!(who.boss.horns || who.boss.crown)); P.svg = w.querySelector("svg");
        P.root.style.setProperty("--aura", who.boss.aura || "#8E6BE8");
        q(".bp-math").hidden = !who.boss.math;
        if (b.down) BD.animate(P.svg, { move: "ko", loop: true, gap: 0 }); else BD.animate(P.svg);
    }
    q(".bp-name").innerHTML = icon("crown", "bp-ic bp-crown") + "<span></span>" + (b.lv > 1 ? '<span class="bp-lv">Boss ' + b.lv + "</span>" : "");
    q(".bp-name span").textContent = who.name;
    q(".bp-days").textContent = b.down ? "Beaten! New boss Monday" : dl > 1 ? dl + " school days left" : dl === 1 ? "Last day to beat it" : "It heals a bit and comes back Monday";
    q(".bp-days").className = "bp-days" + (!b.down && dl <= 1 ? " bp-urgent" : "");
    const heal = q(".bp-heal"); heal.hidden = !(b.healed > 0 && !b.down) || setting;
    if (!heal.hidden) heal.innerHTML = icon("heart") + "<span>It healed " + fmt(b.healed) + " HP since last week</span>";
    // new hits since the last look: play them one after another; on the first look, show where things stand
    const feed = Array.isArray(b.feed) ? b.feed : [], newest = feed.reduce((m, x) => Math.max(m, x[2] || 0), 0);
    const fresh = P.seen < 0 ? [] : feed.filter((x) => x[2] > P.seen);
    if (P.seen < 0 || P.shown == null) P.shown = left + fresh.reduce((s, x) => s + x[1], 0);
    P.seen = Math.max(P.seen, newest);
    q(".bp-stage").className = "bp-stage bp-" + phase;
    feedList(feed, fresh.length);
    P.left = left;   // Dec 21: where the bar ends up, always the newest count; hits still playing from an earlier save can't leave it too high
    if (!fresh.length && !P.queue) { P.shown = left; bar(b, left, false); }
    const per0 = P.per; P.queue = (P.queue || 0) + fresh.length;
    fresh.forEach((x, i) => setTimeout(() => { if (P.per === per0) hitFx(x[0], x[1], b, --P.queue <= 0); }, i * (reduce() ? 60 : 420)));
    const was = P.phase; P.phase = phase;
    if (was && was !== phase) setTimeout(() => turnFx(phase, b), fresh.length * (reduce() ? 60 : 420) + 250);
    else if (!was && b.down && P.svg) BD.animate(P.svg, { move: "ko", loop: true, gap: 0 });
}

function bar(b, shown, ghostLag) {
    const pct = (v) => Math.max(0, Math.min(100, (100 * v) / Math.max(1, b.max))).toFixed(2) + "%";
    const fill = q(".bp-fill"), ghost = q(".bp-ghost"), hpt = q(".bp-hp");
    fill.style.width = pct(shown); fill.className = "bp-fill bp-f-" + phaseOf({ max: b.max, dmg: b.max - shown, down: shown <= 0 ? 1 : 0 });
    if (ghostLag) setTimeout(() => { ghost.style.width = pct(shown); }, 450); else ghost.style.width = pct(shown);
    hpt.textContent = fmt(shown) + " / " + fmt(b.max) + " HP";
    q(".bp-bar").setAttribute("aria-valuenow", String(Math.round(shown))); q(".bp-bar").setAttribute("aria-valuemax", String(b.max));
}

function feedList(feed, nNew) {
    const ol = q(".bp-feed"); ol.innerHTML = "";
    const show = feed.slice(-5).reverse();
    if (!show.length) { const li = mk("li", "bp-empty", "Right Fact Blitz answers in the Student hub hit the boss."); ol.appendChild(li); return; }
    show.forEach((x, i) => { const li = mk("li", i < nNew ? "bp-new" : ""); li.appendChild(mk("span", "bp-fn", x[0])); li.appendChild(mk("span", "bp-fh", "hit for " + x[1])); ol.appendChild(li); });
}

function hitFx(nm, n, b, last) {
    P.shown = last ? P.left : Math.max(P.left, P.shown - n);
    if (!P.root || !P.root.isConnected) return;
    bar(b, P.shown, true);
    play(n >= 10 ? "big" : "hit");
    if (P.svg && !(b.down && last)) BD.emote(P.svg, "hit");
    const st = q(".bp-stage"); st.classList.remove("bp-flash"); void st.offsetWidth; st.classList.add("bp-flash");
    if (reduce()) return;
    st.classList.remove("bp-shake", "bp-hard"); void st.offsetWidth; st.classList.add("bp-shake"); if (n >= 10) st.classList.add("bp-hard");
    const fx = q(".bp-fx"), d = mk("div", "bp-dmg" + (n >= 10 ? " bp-crit" : ""));
    d.style.left = 30 + Math.random() * 40 + "%"; d.appendChild(mk("b", null, "-" + n)); d.appendChild(mk("span", null, nm));
    fx.appendChild(d); setTimeout(() => d.remove(), 1500);
    for (let i = 0; i < (n >= 10 ? 14 : 8); i++) {
        const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 60, p = mk("i", "bp-spark");
        p.style.setProperty("--dx", (Math.cos(a) * r).toFixed(0) + "px"); p.style.setProperty("--dy", (Math.sin(a) * r).toFixed(0) + "px");
        fx.appendChild(p); setTimeout(() => p.remove(), 700);
    }
}

function turnFx(phase, b) {
    const ban = q(".bp-banner");
    const say = (t, cls) => { ban.textContent = t; ban.className = "bp-banner " + cls; ban.hidden = false; clearTimeout(ban._t); ban._t = setTimeout(() => { ban.hidden = true; }, 3200); };
    if (phase === "down") {
        if (P.svg) BD.animate(P.svg, { move: "ko", loop: true, gap: 0 });
        play("win"); say("Defeated!", "bp-win"); confetti();
    } else if (phase === "angry" || phase === "last") {
        if (P.svg) BD.emote(P.svg, "roar");
        play("roar"); say(phase === "last" ? "Last stand!" : "It's angry!", "bp-mad");
    } else if (phase === "fresh" && b.healed) { play("heal"); }
}

function confetti() {
    if (reduce()) return;
    const fx = q(".bp-fx"), cols = ["#FFD84A", "#2FB46B", "#3A7BD5", "#E5484D", "#F28CB8", "#FFFFFF"];
    for (let i = 0; i < 46; i++) {
        const c = mk("i", "bp-conf"); c.style.left = Math.random() * 100 + "%"; c.style.background = cols[i % cols.length];
        c.style.animationDelay = (Math.random() * 0.6).toFixed(2) + "s"; c.style.setProperty("--rot", (Math.random() * 720 - 360).toFixed(0) + "deg");
        fx.appendChild(c); setTimeout(() => c.remove(), 3200);
    }
}

// Every second: an angry boss roars now and then; nothing runs once the panel is closed.
let tickN = 0;
/* ---------- Start together (Dec 17) ---------- */
const tgPath = () => "settings/go-" + perKey(P.per);
/* Dec 21: the board's shared clock (js/boardApp.js now). Students' pages go by the server's clock, so a board PC a few
   seconds off started class games early or late, and one a minute off never showed them. */
const clock = () => (P.api && P.api.now ? P.api.now() : Date.now());
const tgNow = () => tgState(P.tg, clock());
const tgName = (k) => (FB_SETS.find((x) => x[0] === k) || [k, k])[1];
function tgSetPick() { try { const k = localStorage.getItem(TG_SET_KEY); if (FB_SETS.some((x) => x[0] === k)) return k; } catch { /* fine */ } return "mul"; }
async function tgWrite(fn) {
    const st = P.api.store(); if (!st || P.tgBusy) return;
    P.tgBusy = true; P.tgSig = ""; draw();
    try { await fn(st); } catch { /* the watch shows what stuck */ }
    P.tgBusy = false; P.tgSig = ""; draw();
}
// Open: the whole document, fresh (no names from an earlier game). Start: only at, merged, so no name that just joined is lost.
const tgOpen = () => { const set = tgSetPick(); P.tgPick = false; return tgWrite((st) => st.save(tgPath(), { o: clock(), set, at: 0, in: [] })); };
const tgStart = () => tgWrite((st) => (st.rooms && st.rooms.uid() ? st.rooms.save("teacher/" + st.rooms.uid() + "/" + tgPath(), { at: clock() + TG.lead }, true) : null));
const tgClose = () => { P.tgPick = false; return tgWrite((st) => st.save(tgPath(), { o: 0 })); };
const tbtn = (cls, txt, fn, ic) => { const b = mk("button", "bp-btn " + cls); b.type = "button"; b.innerHTML = (ic ? icon(ic) : "") + "<span></span>"; b.querySelector("span").textContent = txt; b.onclick = fn; b.disabled = P.tgBusy; return b; };
/** Draws the class game where the feed goes. Returns whether it is showing. */
function tgDraw(setting) {
    const box = q(".bp-tg"), g = tgNow(), edit = P.api.edit(), t = clock();
    P.tgSt = g.st;
    const gb = q(".bp-game"); gb.hidden = !edit; gb.setAttribute("aria-expanded", String(P.tgPick || g.st !== "none"));
    const show = !setting && (g.st !== "none" || (edit && P.tgPick));
    box.hidden = !show;
    // the big countdown on the stage
    const cnt = q(".bp-count"), left = g.at ? Math.ceil((g.at - t) / 1000) : 0;
    if (g.st === "count") { cnt.hidden = false; cnt.className = "bp-count" + (left <= 3 ? " bp-hot" : ""); if (cnt.textContent !== String(left)) { cnt.textContent = String(left); if (left <= 3 && P.tgLast !== left) play("tick"); } }
    else if (g.st === "run" && t - g.at < 1500) { if (cnt.textContent !== "GO!") { cnt.textContent = "GO!"; cnt.className = "bp-count bp-go"; play("go"); } cnt.hidden = false; }
    else cnt.hidden = true;
    P.tgLast = left;
    // a quick timer only while counting down or running
    const fast = g.st === "count" || g.st === "run";
    if (fast && !P.tgTimer) P.tgTimer = setInterval(() => { if (!P.root || !P.root.isConnected) { clearInterval(P.tgTimer); P.tgTimer = 0; return; } tgDraw(edit && P.open); }, 250);
    if (!fast && P.tgTimer) { clearInterval(P.tgTimer); P.tgTimer = 0; }
    if (!show) { P.tgSig = ""; return false; }
    const runLeft = g.st === "run" ? Math.max(0, Math.ceil((g.at + TG.run - t) / 1000)) : 0;
    const sig = [g.st, g.set, g.nms.length, g.tch, runLeft, P.tgPick, P.tgBusy, edit, g.st === "count" ? left : ""].join("|");
    if (sig === P.tgSig) return true;
    P.tgSig = sig; box.innerHTML = "";
    const hd = (txt) => box.appendChild(mk("p", "bp-tghd", txt));
    const tip = (txt) => box.appendChild(mk("p", "bp-tip", txt));
    const row = () => box.appendChild(mk("div", "bp-tgbtns"));
    const names = () => {
        const w = box.appendChild(mk("div", "bp-tgnames")), list = g.nms.slice(-14);
        if (!g.nms.length) { w.appendChild(mk("span", "bp-tgwait", "Waiting for the first student…")); return; }
        list.forEach((nm, i) => { const c = w.appendChild(mk("span", "bp-tgnm" + (i === list.length - 1 && g.st === "lobby" ? " bp-tgnew" : "") + (nm === g.tch ? " bp-tgtch" : ""), nm)); if (nm === g.tch) c.appendChild(mk("b", "bp-tgtag", "Teacher")); });   // Dec 18: the teacher plays too
        if (g.nms.length > list.length) w.appendChild(mk("span", "bp-tgmore", "+" + (g.nms.length - list.length) + " more"));
    };
    if (g.st === "none") {   // the teacher picks a set
        hd("Class game: everyone plays Fact Blitz at the same time");
        const chips = box.appendChild(mk("div", "bp-chips bp-tgsets")), pick = tgSetPick();
        FB_SETS.forEach(([k, name, sym]) => { const c = mk("button", "bp-chip"); c.type = "button"; c.textContent = sym + "  " + name; c.setAttribute("aria-pressed", String(k === pick)); c.onclick = () => { try { localStorage.setItem(TG_SET_KEY, k); } catch { /* fine */ } P.tgSig = ""; tgDraw(false); }; chips.appendChild(c); });
        const r = row(); r.append(tbtn("bp-prime", "Open the lobby", tgOpen, "bolt"), tbtn("", "Not now", () => { P.tgPick = false; P.tgSig = ""; draw(); }));
        tip("Students tap Join in their Arcade. You start it when they're in. Every right answer hits the boss.");
    } else if (g.st === "lobby") {
        hd(tgName(g.set) + ": " + g.nms.length + (g.nms.length === 1 ? " student joined" : " students joined"));
        tip("Open the Arcade on your Student hub and tap Join.");
        names();
        if (edit) { const r = row(); r.append(tbtn("bp-prime", "Start", tgStart, "bolt"), tbtn("", "Close", tgClose)); }
    } else if (g.st === "count") {
        hd("Get ready! " + tgName(g.set) + " starts in " + left);
        names();
        if (edit) { const r = row(); r.append(tbtn("", "Stop", tgClose)); }
    } else if (g.st === "run") {
        hd(tgName(g.set) + ": " + runLeft + " seconds left");
        const tb = box.appendChild(mk("div", "bp-tgtime")), fill = tb.appendChild(mk("i")); fill.style.width = (100 * runLeft / (TG.run / 1000)).toFixed(1) + "%";
        tip(g.nms.length + (g.nms.length === 1 ? " student is" : " students are") + " playing. Every right answer hits when the minute is up.");
    } else {
        hd("Time! The hits are coming in");
        if (edit) { const r = row(); r.append(tbtn("", "Play again", () => { P.tgPick = true; tgClose(); P.tgPick = true; }, "bolt"), tbtn("", "Done", tgClose)); }
    }
    return true;
}

function idle() {
    if (!P.root || !P.root.isConnected) { clearInterval(P.timer); P.timer = 0; return; }
    tickN++;
    if (P.tg) { const st = tgNow().st; if (st !== P.tgSt) { P.tgSig = ""; draw(); } }
    if (!P.svg || reduce()) return;
    if ((P.phase === "angry" && tickN % 16 === 0) || (P.phase === "last" && tickN % 9 === 0)) BD.emote(P.svg, "roar");
    if (P.phase === "fresh" && tickN % 20 === 0) BD.emote(P.svg, "hop");
}

/** For the preview pictures and the demo board: play hits as if they had just come in. */
export function demoHits(list) {
    const now = Date.now(), doc = Object.assign({}, P.doc || {}), feed = (doc.feed || []).slice();
    let dmg = doc.dmg || 0; list.forEach(([nm, n], i) => { feed.push([nm, n, now + i]); dmg += n; });
    doc.feed = feed.slice(-8); doc.dmg = dmg; if (doc.max && dmg >= doc.max) { doc.dmg = doc.max; doc.down = now; }
    P.doc = doc; draw();
}

let styled = false;
function styleOnce() {
    if (styled || typeof document === "undefined") return; styled = true;
    const s = document.createElement("style"); s.id = "bossPanelCss"; s.textContent = CSS; document.head.appendChild(s);
}
const CSS = `
.float.tool-boss{width:26em}
.tool-boss .in{padding:.3em .4em}
.bp{--aura:#8E6BE8;width:100%;height:100%;display:flex;flex-direction:column;gap:.3em;min-height:0;font-size:.9em}
.bp [hidden]{display:none!important}
.bp-top{display:flex;align-items:center;justify-content:space-between;gap:.5em;flex-wrap:wrap}
.bp-name{display:flex;align-items:center;gap:.35em;font-weight:800;font-size:1.05em;white-space:nowrap}
.bp-crown{width:1.1em;height:1.1em;color:#F5C518}
.bp-lv{font-size:.65em;font-weight:700;padding:.15em .5em;border-radius:1em;background:color-mix(in srgb,var(--aura) 28%,transparent);border:1px solid color-mix(in srgb,var(--aura) 60%,transparent)}
.bp-days{font-size:.72em;font-weight:600;opacity:.85;white-space:nowrap}
.bp-days.bp-urgent{color:#F5C518;opacity:1}
.bp-stage{position:relative;flex:1 0 15em;border-radius:.9em;overflow:hidden;background:radial-gradient(circle at 50% 62%,color-mix(in srgb,var(--aura) 40%,transparent) 0,color-mix(in srgb,var(--navy,#0b1a3a) 92%,#000) 68%);border:1px solid color-mix(in srgb,var(--aura) 45%,rgba(255,255,255,.15));box-shadow:inset 0 0 2.4em rgba(0,0,0,.45)}
.bp-stage::after{content:"";position:absolute;left:18%;right:18%;bottom:4%;height:9%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.55),transparent)}
.bp-aura{position:absolute;inset:-20%;background:conic-gradient(from 0deg,transparent,color-mix(in srgb,var(--aura) 55%,transparent),transparent 30%,color-mix(in srgb,var(--aura) 45%,transparent),transparent 62%);filter:blur(1.4em);opacity:.35;animation:bpSpin 14s linear infinite}
.bp-angry .bp-aura{opacity:.6;animation-duration:7s}
.bp-last .bp-aura{opacity:.85;animation-duration:3.5s;background:conic-gradient(from 0deg,transparent,#E5484D,transparent 30%,#F28C28,transparent 62%)}
.bp-last{animation:bpThrob 1.2s ease-in-out infinite}
.bp-down .bp-aura{opacity:.12;animation:none}
.bp-down .bp-who{filter:saturate(.35) brightness(.8)}
.bp-who{position:absolute;inset:4% 0 3%;display:flex;align-items:flex-end;justify-content:center;z-index:1}
.bp-who svg{height:100%;width:auto;max-width:100%;transform:scale(1.14);transform-origin:50% 97%;filter:drop-shadow(0 0 .5em color-mix(in srgb,var(--aura) 70%,transparent))}
.bp-ring{position:absolute;left:50%;bottom:5%;width:46%;height:12%;transform:translateX(-50%);border-radius:50%;border:2px solid color-mix(in srgb,var(--aura) 80%,#fff);opacity:0;z-index:0;animation:bpRing 2.6s ease-out infinite}
.bp-ring+.bp-ring{animation-delay:1.3s}
.bp-angry .bp-ring{animation-duration:1.6s}
.bp-last .bp-ring{animation-duration:1s;border-color:#FF6B5E}
.bp-down .bp-ring{display:none}
/* Dec 21: a boss with horns fits; its horns were cut off by the top of the frame */
.bp-who.bp-tall svg{transform:scale(1)}
.bp-flash .bp-who svg{animation:bpFlash .32s ease-out}
.bp-shake{animation:bpShake .32s linear}
.bp-shake.bp-hard{animation:bpShake .45s linear}
.bp-fx{position:absolute;inset:0;pointer-events:none;z-index:2}
.bp-dmg{position:absolute;top:34%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;animation:bpFloat 1.4s ease-out forwards;text-shadow:0 .08em 0 #000,0 0 .4em rgba(0,0,0,.7)}
.bp-dmg b{font-size:2em;font-weight:900;color:#FFE066;line-height:1}
.bp-dmg span{font-size:.72em;font-weight:700;color:#fff}
.bp-crit b{font-size:2.8em;color:#FF7A45}
.bp-spark{position:absolute;left:50%;top:45%;width:.45em;height:.45em;border-radius:50%;background:#FFE066;box-shadow:0 0 .6em #FFB020;animation:bpSpark .65s ease-out forwards}
.bp-conf{position:absolute;top:-6%;width:.5em;height:.8em;border-radius:.1em;animation:bpConf 2.8s ease-in forwards}
.bp-banner{position:absolute;left:50%;bottom:20%;transform:translateX(-50%);z-index:3;font-weight:900;font-size:1.6em;letter-spacing:.02em;padding:.15em .7em;border-radius:.4em;white-space:nowrap;animation:bpBan .5s cubic-bezier(.2,1.6,.4,1)}
.bp-mad{background:#B4232A;color:#fff;box-shadow:0 0 1.4em #E5484D}
.bp-win{background:#F5C518;color:#2a1d00;box-shadow:0 0 1.4em #FFE066}
.bp-bar{position:relative;height:1.5em;border-radius:.75em;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.22);overflow:hidden;flex:none}
.bp-ghost,.bp-fill{position:absolute;left:0;top:0;bottom:0;border-radius:.75em}
.bp-ghost{background:#FFF3B0;transition:width .9s ease-in .15s}
.bp-fill{transition:width .18s ease-out;background:linear-gradient(90deg,#1B9E54,#3FD37A)}
.bp-fill.bp-f-angry{background:linear-gradient(90deg,#C97A06,#F5C518)}
.bp-fill.bp-f-last,.bp-fill.bp-f-down{background:linear-gradient(90deg,#9B1C22,#E5484D)}
.bp-hp{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:.78em;color:#fff;text-shadow:0 1px 2px #000;font-variant-numeric:tabular-nums}
.bp-heal{display:flex;align-items:center;gap:.35em;justify-content:center;font-size:.7em;font-weight:600;color:#9BE7B5}
.bp-heal svg{width:1em;height:1em}
.bp-feed{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:.25em .4em;justify-content:center;flex:none;max-height:3.6em;overflow:hidden}
.bp-feed li{display:flex;gap:.3em;align-items:baseline;font-size:.7em;padding:.15em .55em;border-radius:1em;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);white-space:nowrap}
.bp-feed li.bp-new{background:color-mix(in srgb,#F5C518 30%,transparent);border-color:#F5C518;animation:bpPop .4s ease-out}
.bp-feed li.bp-empty{white-space:normal;text-align:center;opacity:.8}
.bp-fn{font-weight:700}
.bp-fh{opacity:.85}
.bp-ctl{display:flex;gap:.4em;justify-content:center;flex:none}
.bp-tg{display:flex;flex-direction:column;align-items:center;gap:.3em;flex:none;text-align:center;padding:.35em .5em;border-radius:.6em;background:rgba(127,174,221,.12);border:1px solid rgba(127,174,221,.35)}
.bp-tghd{margin:0;font-weight:800;font-size:.8em}
.bp-tgsets{max-height:6.4em;overflow-y:auto}
.bp-tgsets .bp-chip{font-size:.56em;padding:.22em .55em}
.bp-tgbtns{display:flex;gap:.4em;justify-content:center;flex-wrap:wrap}
.bp-prime{background:var(--gold,#F2B33D);border-color:var(--gold,#F2B33D);color:#2B1A00;font-weight:800;font-size:.7em}
.bp-btn:disabled{opacity:.55;cursor:default}
.bp-tgnames{display:flex;flex-wrap:wrap;gap:.25em;justify-content:center;max-height:3.4em;overflow:hidden}
.bp-tgnm,.bp-tgmore,.bp-tgwait{font-size:.58em;padding:.15em .55em;border-radius:1em;background:rgba(255,255,255,.12);font-weight:700}
.bp-tgtch{background:rgba(242,179,61,.22);box-shadow:inset 0 0 0 1px rgba(242,179,61,.6)}.bp-tgtag{margin-left:.4em;font-size:.72em;text-transform:uppercase;letter-spacing:.06em;color:var(--amber,#F2B33D)}
.bp-tgwait{background:none;opacity:.8;font-weight:600}
.bp-tgnew{animation:bpPop .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes bpPop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
.bp-tgtime{width:100%;height:.45em;border-radius:1em;background:rgba(255,255,255,.15);overflow:hidden}
.bp-tgtime i{display:block;height:100%;background:var(--gold,#F2B33D);transition:width .25s linear}
.bp-count{position:absolute;inset:0;display:grid;place-items:center;z-index:4;font-weight:900;font-size:5em;color:#fff;text-shadow:0 .06em .3em rgba(0,0,0,.6);pointer-events:none;animation:bpPop .35s cubic-bezier(.2,1.6,.4,1)}
.bp-count.bp-hot{color:#FFD36B}
.bp-count.bp-go{color:#7CF29A;font-size:4em}
@media (prefers-reduced-motion:reduce){.bp-tgnew,.bp-count{animation:none}}
.bp-btn{display:inline-flex;align-items:center;gap:.3em;font-size:.62em;padding:.3em .7em;border-radius:1em;border:1px solid var(--blue,#3A7BD5);background:transparent;color:inherit;cursor:pointer}
.bp-btn[aria-pressed="true"],.bp-btn[aria-expanded="true"]{background:var(--blue,#3A7BD5);color:var(--on,#fff)}
.bp-ic{width:1.1em;height:1.1em;flex:none}
.bp-set{display:flex;flex-direction:column;align-items:center;gap:.3em;flex:none}
.bp-sethd{margin:0;font-weight:700;font-size:.8em}
.bp-chips{display:flex;flex-wrap:wrap;gap:.3em;justify-content:center}
.bp-chip{font-size:.66em;padding:.3em .75em;border-radius:1em;border:1px solid var(--blue,#3A7BD5);background:transparent;color:inherit;cursor:pointer;font-variant-numeric:tabular-nums}
.bp-chip[aria-pressed="true"]{background:var(--blue,#3A7BD5);color:var(--on,#fff)}
.bp-off{border-style:dashed}
.bp-tip{margin:0;font-size:.66em;opacity:.8;text-align:center}
.bp-none{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.3em;text-align:center}
.bp-big{width:2.6em;height:2.6em;color:#F5C518}
.bp-nonehd{margin:0;font-weight:800}
.bp-math{position:absolute;inset:0;z-index:0;pointer-events:none}
.bp-math i{position:absolute;bottom:-12%;left:calc(6% + var(--i) * 12%);font:800 1.15em/1 "Bricolage Grotesque",Arial,sans-serif;font-style:normal;color:color-mix(in srgb,var(--aura) 75%,#fff);opacity:0;text-shadow:0 0 .5em var(--aura);animation:bpMath 7s linear infinite;animation-delay:calc(var(--i) * -0.9s)}
.bp-angry .bp-math i{animation-duration:4.5s}
.bp-last .bp-math i{animation-duration:2.8s;color:#FFB4A8}
.bp-down .bp-math{display:none}
.bp-me{display:flex;flex-direction:column;gap:.3em;width:100%;padding-top:.35em;border-top:1px solid rgba(255,255,255,.16)}
.bp-mehd{display:flex;align-items:center;justify-content:center;gap:.5em}
.bp-mebody{display:flex;gap:.4em;align-items:center}
.bp-mepv{flex:none;width:5.4em;display:flex;justify-content:center}
.bp-mepv svg{width:100%;height:auto}
.bp-merows{flex:1;min-width:0;display:flex;flex-direction:column;gap:.22em}
.bp-merow{display:flex;align-items:center;gap:.35em}
.bp-mel{flex:none;width:4.6em;font-size:.62em;font-weight:700;opacity:.85}
.bp-mechips{justify-content:flex-start;gap:.22em}
.bp-mechips .bp-chip{font-size:.58em;padding:.22em .55em}
.bp-sw{width:1.15em;height:1.15em;border-radius:50%;border:2px solid rgba(255,255,255,.35);padding:0;cursor:pointer;flex:none}
.bp-sw[aria-pressed="true"]{border-color:#fff;box-shadow:0 0 0 2px var(--blue,#3A7BD5)}
.bp-mename{flex:1;min-width:0;font:inherit;font-size:.66em;padding:.25em .5em;border-radius:.5em;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.25);color:inherit}
@keyframes bpMath{0%{transform:translateY(0) rotate(-8deg);opacity:0}15%{opacity:.55}85%{opacity:.4}100%{transform:translateY(-15em) rotate(10deg);opacity:0}}
@keyframes bpRing{0%{transform:translateX(-50%) scale(.4);opacity:.9}100%{transform:translateX(-50%) scale(1.9);opacity:0}}
@keyframes bpSpin{to{transform:rotate(360deg)}}
@keyframes bpThrob{50%{box-shadow:inset 0 0 3em rgba(229,72,77,.55)}}
@keyframes bpFlash{0%{filter:brightness(2.6) saturate(0) drop-shadow(0 0 .8em #fff)}100%{filter:drop-shadow(0 0 .5em color-mix(in srgb,var(--aura) 70%,transparent))}}
@keyframes bpShake{0%,100%{transform:translate(0,0)}20%{transform:translate(-.35em,.15em)}40%{transform:translate(.3em,-.2em)}60%{transform:translate(-.25em,.1em)}80%{transform:translate(.15em,-.05em)}}
@keyframes bpFloat{0%{transform:translate(-50%,.4em) scale(.6);opacity:0}15%{transform:translate(-50%,0) scale(1.15);opacity:1}100%{transform:translate(-50%,-3.2em) scale(1);opacity:0}}
@keyframes bpSpark{to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}
@keyframes bpConf{to{transform:translateY(22em) rotate(var(--rot));opacity:.2}}
@keyframes bpBan{0%{transform:translateX(-50%) scale(.3);opacity:0}100%{transform:translateX(-50%) scale(1);opacity:1}}
@keyframes bpPop{0%{transform:scale(.7)}60%{transform:scale(1.12)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.bp-aura,.bp-last,.bp-math i,.bp-ring{animation:none}.bp-math i{opacity:.35;bottom:auto;top:calc(10% + var(--i) * 9%)}}
`;
