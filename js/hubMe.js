/* ==========================================
   Anchor Board — Student hub, "My stats" (Eddie, Dec 15 2026: "On their dashboard can it show their stats, for
   vault raid, their character, scores on fact blitz. Make this premium ... user friendly").

   One student's own record only (the hub server sends kids[their key] from teacher/{uid}/profiles/{period}, slimmed:
   functions-hub/core.js slimKid). Never a class list, a rank or anyone else. Everything here only goes up: level is
   locks cracked (and a cracked lock never locks again), XP and bests never drop, Fact Blitz shows the best and the
   change since the first check (CLAUDE.md: scores only go up, reward accuracy and strategy, not speed).
   Uses the same rules as the games: js/profileCore.js (levels, locks, badges), js/factCore.js (Fact Blitz),
   js/buddy.js (the character, drawn and brought to life).
========================================== */
import * as PC from "./profileCore.js?v=2";
import * as F from "./factCore.js?v=3";
import * as Buddy from "./buddy.js?v=2";
import * as C3 from "./char3d.js?v=3";   // Dec 21: the character in real 3D, the drawing where a device can't

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const NS = "http://www.w3.org/2000/svg";
const ICON = {
    lock: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    open: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 7.6-1.8"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M14.5 9.5c-.6-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 1.9s1 1.5 2.5 1.8 2.6.8 2.6 1.9-1.1 1.9-2.6 1.9c-1.1 0-2.1-.5-2.7-1.3"/>',
    game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 11v3M6 12.5h3M15.5 11.5h.01M18 13.5h.01"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9"/>',
    fix: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    flame: '<path d="M12 22c4 0 7-2.8 7-6.8 0-4.4-3.6-6.5-4.6-10.2-2.5 1.6-3.4 4-3.2 6-1.2-.6-2-1.9-2.2-3.4C6.7 9.3 5 11.9 5 15.2 5 19.2 8 22 12 22z"/>',
    gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8S10.5 3 7.8 4.2 9 8 12 8zM12 8s1.5-5 4.2-3.8S15 8 12 8z"/>',
    team: '<circle cx="8" cy="9" r="3"/><circle cx="16.5" cy="9" r="3"/><path d="M2.5 19a5.5 5.5 0 0 1 11 0M11 19a5.5 5.5 0 0 1 11 0"/>',
};
const icon = (k, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); s.innerHTML = ICON[k]; return s; };
const fmt = (n) => Math.round(+n || 0).toLocaleString();
const BADGE_ICON = { lock1: "open", eq: "bolt", comeback: "fix", steady: "target", team: "team", lock5: "star" };
const shortDay = (d) => { const t = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString([], { month: "short", day: "numeric" }); };

/** The facts the page shows, from the slim record. Pure (tools/hub/hub-me.test.mjs). */
export function meFacts(me) {
    const kid = me || {}, topics = Object.entries(kid.t || {}).map(([k, t]) => Object.assign({ k }, t, { open: PC.cracked(t), p: PC.lockProgress(t) }));
    const lv = topics.filter((t) => t.open).length, b = Array.isArray(kid.b) ? kid.b : [];
    const sets = F.SETS.map(([k, name, sym]) => ({ k, name, sym, rec: (kid.fl || {})[k] })).filter((s) => s.rec && (s.rec.h || []).length)
        .map((s) => Object.assign(s, { pts: F.flPoints(s.rec), trend: F.flTrend(s.rec) }));
    const who = { xp: +kid.xp || 0, lv, b };
    const unlocks = [];
    Buddy.PARTS.forEach(([pk, part, list]) => list.forEach(([name, need]) => { if (need && !Buddy.earned(need, who)) unlocks.push({ part, name, need, how: Buddy.needText(need), gap: need.xp ? need.xp - who.xp : need.lv ? (need.lv - lv) * 400 : 5000 }); }));
    unlocks.sort((a, b2) => a.gap - b2.gap || a.name.localeCompare(b2.name));
    const seen = new Set(), next = unlocks.filter((u) => { const k = u.name; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
    return {
        played: !!me && (who.xp > 0 || +kid.g > 0 || topics.length > 0 || sets.length > 0 || b.length > 0), xp: who.xp, coins: Math.max(0, (+kid.bank || 0) - (+kid.sp || 0)), games: +kid.g || 0, lv, badges: b,
        best: kid.best || {}, fx: +kid.fx || 0, tr: +kid.tr || 0,
        cracked: topics.filter((t) => t.open).sort((a, b2) => String(b2.m).localeCompare(String(a.m))),
        going: topics.filter((t) => !t.open && +t.a > 0).sort((a, b2) => b2.p.pct - a.p.pct || (+b2.a) - (+a.a)),
        next: PC.nextLock(kid), sets, unlocks: next, lk: kid.lk || "",
    };
}

/** A ring that fills to frac (0..1), with words in the middle. */
function ring(frac, big, small, cls) {
    const w = el("div", "me-ring " + (cls || "")), s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 120 120"); s.setAttribute("aria-hidden", "true");
    const C = 2 * Math.PI * 50, f = Math.max(0, Math.min(1, frac || 0));
    s.innerHTML = '<circle cx="60" cy="60" r="50" class="bg"/><circle cx="60" cy="60" r="50" class="fg" stroke-dasharray="' + (f * C).toFixed(1) + " " + C.toFixed(1) + '" transform="rotate(-90 60 60)"/>';
    const t = el("div", "me-ringt"); t.append(el("b", null, big)); if (small) t.append(el("small", null, small));
    w.append(s, t); return w;
}
function bar(label, have, need) {
    const r = el("div", "me-bar"), top = el("div", "me-bartop");
    top.append(el("span", null, label), el("b", null, Math.min(have, need) + " / " + need));
    const tr = el("div", "me-track"), fill = el("i"); fill.style.width = Math.round(100 * Math.min(1, have / need)) + "%"; if (have >= need) fill.className = "full";
    tr.append(fill); r.append(top, tr); return r;
}
function card(cls, kick, title) { const c = el("section", "me-card " + cls); if (kick) c.append(el("p", "me-kick", kick)); if (title) c.append(el("h3", null, title)); return c; }

/** The character on its pedestal. It turns when dragged; the element's _c3 (js/char3d.js) changes its look, moves and Store things. */
export function hero(nm, lk, opts = {}) {
    const look = lk && Buddy.validLook(lk) ? lk : Buddy.seedLook(nm || "");
    const w = el("div", "me-hero" + (opts.small ? " small" : ""));
    const stage = el("div", "me-stage");
    w.append(el("div", "me-glow"), stage, el("div", "me-plinth"));
    C3.character(w, stage, look, { size: opts.small ? 150 : 230, move: opts.move || "wave", delay: 0.3, plinth: true, drag: true, high: 128, up: 49 });
    return w;
}

/** A little cheer when they open their stats. */
export function cheer(heroEl) { if (heroEl && heroEl._c3) heroEl._c3.play("cheer"); }

/** The whole "My stats" view. */
export function meView(me, nm) {
    const f = meFacts(me), wrap = el("div", "me");
    if (!f.played) {
        const c = card("me-empty", "", "Your stats start in class");
        c.append(el("p", null, "Play Vault Raid or Fact Blitz and your level, XP, coins, topic locks and Fact Blitz scores show up here."));
        wrap.append(c); return wrap;
    }

    // the four numbers
    const tiles = el("div", "me-tiles");
    const tile = (ic, big, label, cls) => { const t = el("div", "me-tile " + (cls || "")); const i = el("span", "me-tic"); i.append(icon(ic)); t.append(i, el("b", null, big), el("span", null, label)); return t; };
    tiles.append(tile("open", String(f.lv), f.lv === 1 ? "Level · 1 lock cracked" : "Level · " + f.lv + " locks cracked", "lv"), tile("star", fmt(f.xp), "XP", "xp"), tile("coin", fmt(f.coins), "Coins to spend", "coin"), tile("game", fmt(f.games), f.games === 1 ? "Game played" : "Games played", "gm"));
    wrap.append(tiles);

    const grid = el("div", "me-grid");
    // next lock
    if (f.next) {
        const c = card("me-next", "Next lock", f.next.l || f.next.k);
        const row = el("div", "me-nextrow"); row.append(ring(f.next.pct / 100, f.next.pct + "%", "there", "amber"));
        const bars = el("div", "me-bars");
        bars.append(bar("Right answers", f.next.r, f.next.rNeed), bar("Right in your last 8", f.next.rec, f.next.recNeed), bar("Different days", f.next.d, f.next.dNeed));
        row.append(bars); c.append(row);
        if (f.next.left) c.append(el("p", "me-hint", "To crack it: " + f.next.left + "."));
        grid.append(c);
    }
    // Fact Blitz
    if (f.sets.length) grid.append(blitzCard(f.sets));
    // topic locks
    {
        const c = card("me-locks", "Topic locks", f.cracked.length ? f.cracked.length + " cracked" : "None cracked yet");
        const list = el("ul", "me-locklist");
        f.cracked.slice(0, 8).forEach((t) => { const li = el("li", "open"); li.append(icon("open"), el("span", null, t.l || t.k), el("small", null, t.m ? "Cracked " + shortDay(t.m) : "Cracked")); list.append(li); });
        f.going.slice(0, Math.max(3, 8 - f.cracked.length)).forEach((t) => { const li = el("li"); li.append(icon("lock")); const s = el("span", null, t.l || t.k); const tr = el("i", "me-mini"); const fi = el("b"); fi.style.width = t.p.pct + "%"; tr.append(fi); li.append(s, tr, el("small", null, t.p.pct + "%")); list.append(li); });
        if (!f.cracked.length && !f.going.length) c.append(el("p", "me-hint", "Answer Vault Raid questions on a topic to start its lock."));
        else c.append(list);
        c.append(el("p", "me-foot", "A lock cracks at 5 right, 6 of your last 8 right, on 2 different days. Once it's cracked it stays cracked."));
        grid.append(c);
    }
    // badges
    {
        const c = card("me-badges", "Badges", f.badges.length + " of " + PC.BADGES.length);
        const g = el("div", "me-badgegrid");
        PC.BADGES.forEach(([k, name, how]) => { const on = f.badges.includes(k), b = el("div", "me-badge" + (on ? " on" : "")); const i = el("span", "me-bic"); i.append(icon(BADGE_ICON[k] || "star")); b.append(i, el("b", null, name), el("small", null, on ? "Earned" : how)); b.title = how; g.append(b); });
        c.append(g); grid.append(c);
    }
    // bests
    {
        const c = card("me-bests", "Personal bests", "Vault Raid");
        const l = el("div", "me-bestgrid");
        const one = (ic, big, label) => { const d = el("div", "me-best"); d.append(icon(ic), el("b", null, big), el("span", null, label)); l.append(d); };
        one("coin", fmt(f.best.c), "Most coins in one game");
        one("target", f.best.acc ? Math.round(f.best.acc * 100) + "%" : "–", "Best accuracy in a game");
        one("flame", fmt(f.best.st), "Longest right-answer streak");
        one("fix", fmt(f.fx), "Misses fixed on a second try");
        c.append(l); grid.append(c);
    }
    // character unlocks
    if (f.unlocks.length) {
        const c = card("me-unlock", "Coming up for your character", "Unlock next");
        const ul = el("ul", "me-unlocks");
        f.unlocks.forEach((u) => { const li = el("li"); li.append(icon("gift"), el("span", null, u.name), el("small", null, u.part + " · " + u.how + (u.need.xp ? " (" + fmt(Math.max(0, u.gap)) + " to go)" : ""))); ul.append(li); });
        c.append(ul, el("p", "me-foot", "Tap your character up top to change your look. It's the same character you play as in Vault Raid."));
        grid.append(c);
    }
    wrap.append(grid, el("p", "me-note", "Your stats come from Vault Raid and Fact Blitz in class. Only you and your teacher see them, and they only go up."));
    return wrap;
}

/** Fact Blitz: best per minute for a set, the change since the first check, and a line of every run. */
function blitzCard(sets) {
    const c = card("me-blitz", "Fact Blitz", ""), body = el("div", "me-blitzbody");
    let cur = sets.reduce((a, s) => (s.pts.length > a.pts.length ? s : a), sets[0]).k;
    const chips = el("div", "me-chips");
    const draw = () => {
        chips.replaceChildren(); body.replaceChildren();
        if (sets.length > 1) sets.forEach((s) => { const b2 = btn("me-chip", s.name, () => { cur = s.k; draw(); }); b2.setAttribute("aria-pressed", String(s.k === cur)); chips.append(b2); });
        const s = sets.find((x) => x.k === cur) || sets[0], tr = s.trend;
        const top = el("div", "me-blitztop");
        const big = el("div", "me-blitzbig"); big.append(el("b", null, String(Math.round(tr.best * 10) / 10)), el("span", null, "best right per minute"));
        top.append(big);
        if (tr.n > 1) { const up = tr.change > 0, ch = el("div", "me-change" + (up ? " up" : "")); ch.append(el("b", null, (up ? "+" : "") + tr.change), el("span", null, up ? "per minute since your first " + (s.pts.some((p) => p.check) ? "check" : "run") : "per minute, keep practicing")); top.append(ch); }
        body.append(el("p", "me-setname", s.name + " · " + tr.n + (tr.n === 1 ? " run" : " runs")), top, spark(s.pts));
        const last = s.pts[s.pts.length - 1]; if (last) body.append(el("p", "me-foot", "Latest: " + last.pm + " per minute, " + Math.round(last.acc * 100) + "% right, " + shortDay(last.day) + "."));
    };
    draw(); c.append(chips, body); return c;
}
/** Every run as a line, checks as dots. */
function spark(pts) {
    const W = 320, H = 96, P = 10, max = Math.max(5, ...pts.map((p) => p.pm)) * 1.1, n = pts.length;
    const x = (i) => (n === 1 ? W / 2 : P + (i * (W - 2 * P)) / (n - 1)), y = (v) => H - P - (v / max) * (H - 2 * P);
    const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 " + W + " " + H); s.setAttribute("class", "me-spark"); s.setAttribute("role", "img");
    s.setAttribute("aria-label", "Right per minute on each run: " + pts.map((p) => p.pm).join(", "));
    const line = pts.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.pm).toFixed(1)).join(" ");
    const area = line + " L" + x(n - 1).toFixed(1) + " " + (H - P) + " L" + x(0).toFixed(1) + " " + (H - P) + " Z";
    s.innerHTML = '<defs><linearGradient id="meSparkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2B33D" stop-opacity=".45"/><stop offset="1" stop-color="#F2B33D" stop-opacity="0"/></linearGradient></defs>' +
        '<path d="' + area + '" fill="url(#meSparkG)" stroke="none"/><path d="' + line + '" fill="none" stroke="#F2B33D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
        pts.map((p, i) => '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.pm).toFixed(1) + '" r="' + (p.check ? 5 : 3.5) + '" fill="' + (p.check ? "#fff" : "#F2B33D") + '" stroke="#F2B33D" stroke-width="2"/>').join("");
    return s;
}
