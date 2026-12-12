/* This or That (Math tools, "tot"): the panel. The model is js/totCore.js; the state is S.tools.mt.tot.
   Eddie, 2026-12-12: students vote this or that as they walk in, then the bell ringer breaks the results down with
   questions about what is on the board. He picked all three ways to vote:
     Tap the board   one tap each; the board waits 2 seconds between taps and stops at the class size (the period's roster)
     Chromebooks     students go to /join with the code; one vote per name (a name already voted is greyed for the others)
     Cards           Card check on the teacher's phone; card A is the first choice, B the second...
   The board shows only what students see: the vote, then the graph and the questions. The setup and the live controls
   sit in the panel's side column on the Remote, the Board Builder and the sub page (like the other math tools).
   Chromebook and card votes come in through the Remote: it hosts the room (rooms/{code}, kind "tot", the same rooms and
   rules as Live notes) and copies the counts into the shared state, so keep the Remote open while they vote that way.
   Counts only, never names, on the board. Each finished vote is kept for the day as counts (hist), so a later period can
   compare. */
import * as TC from "./totCore.js?v=1";

const NS = "http://www.w3.org/2000/svg";
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = (k, cls) => `<svg viewBox="0 0 24 24" class="${cls || "tot-ic"}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${TC.ICONS[k] || ""}</svg>`;
const raw = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const BELL = '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>', CHECK = '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    LOCK = '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', EYE = '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
const letterIc = (n, cls) => `<span class="${cls || "tot-ic"} tot-let" aria-hidden="true">${esc(String(n || "?").trim().charAt(0).toUpperCase())}</span>`;
const icOf = (c, cls) => (c.i && TC.ICONS[c.i] ? icon(c.i, cls) : letterIc(c.n, cls));
const today = (now) => { const d = new Date(now); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const joinHost = () => (location.host || "anchorboard.web.app") + "/join";

/* ---------- the graphs (SVG drawn from the counts; every label is escaped) ---------- */
function barG(T, w, h) {
    const n = TC.total(T), max = Math.max(1, ...T.c), step = max > 40 ? 10 : max > 16 ? 4 : max > 8 ? 2 : 1, top = Math.ceil((max + 1) / step) * step;
    const L = 46, B = 64, Tp = 20, ph = h - B - Tp, pw = w - L - 74, gap = pw / T.ch.length, bw = Math.min(130, gap * 0.56);
    let s = `<svg viewBox="0 0 ${w} ${h}" class="tot-g" role="img" aria-label="Bar graph">`;
    for (let v = 0; v <= top; v += step) { const y = Tp + ph - v / top * ph; s += `<line x1="${L}" x2="${L + pw}" y1="${y}" y2="${y}" class="gl"/><text x="${L - 10}" y="${y + 6}" class="gt" text-anchor="end">${v}</text>`; }
    T.ch.forEach((c, i) => {
        const x = L + gap * i + gap / 2 - bw / 2, bh = T.c[i] / top * ph, y = Tp + ph - bh, inside = bh > 56;
        s += `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(bh, 0.01)}" rx="9" fill="${TC.COLS[i]}"/><text x="${x + bw / 2}" y="${inside ? y + 40 : y - 10}" class="gv${inside ? " in" : ""}" text-anchor="middle">${T.c[i]}</text>`;
        s += `<text x="${x + bw / 2}" y="${Tp + ph + 36}" class="gn" text-anchor="middle">${esc(c.n)}</text>`;
    });
    if (n) { const e = n / T.ch.length, y = Tp + ph - e / top * ph, ev = Number.isInteger(e) ? e : e.toFixed(1);
        s += `<line x1="${L}" x2="${L + pw + 6}" y1="${y}" y2="${y}" class="geq"/><text x="${L + pw + 12}" y="${y - 4}" class="geqt">Equal</text><text x="${L + pw + 12}" y="${y + 18}" class="geqt">${ev}</text>`; }
    return s + "</svg>";
}
function pieG(T, w, h) {
    const n = TC.total(T), r = Math.min(w, h) / 2 - 14, cx = w / 2, cy = h / 2; let a0 = -Math.PI / 2, s = `<svg viewBox="0 0 ${w} ${h}" class="tot-g" role="img" aria-label="Circle graph">`;
    if (!n) return s + `<circle cx="${cx}" cy="${cy}" r="${r}" class="gl2" fill="none"/></svg>`;
    const lab = [];
    T.ch.forEach((c, i) => {
        const v = T.c[i]; if (!v) return;
        if (v === n) { s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${TC.COLS[i]}"/>`; lab.push([cx, cy, c.n, v]); return; }
        const a1 = a0 + v / n * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0, p = (a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)], [x0, y0] = p(a0), [x1, y1] = p(a1), m = (a0 + a1) / 2;
        s += `<path d="M${cx} ${cy}L${x0} ${y0}A${r} ${r} 0 ${big} 1 ${x1} ${y1}z" fill="${TC.COLS[i]}" class="pslice"/>`;
        if (v / n >= 0.07) lab.push([cx + r * 0.58 * Math.cos(m), cy + r * 0.58 * Math.sin(m), c.n, v]);
        a0 = a1;
    });
    const fs = Math.max(12, r * 0.13);
    lab.forEach(([x, y, nm, v]) => { s += `<text x="${x}" y="${y - fs * 0.1}" class="pv" style="font-size:${fs}px" text-anchor="middle">${esc(nm)}</text><text x="${x}" y="${y + fs * 1.05}" class="pv2" style="font-size:${fs * 0.82}px" text-anchor="middle">${v} of ${n}</text>`; });
    return s + "</svg>";
}
function tapeG(T, w, h) {
    const n = TC.total(T), pc = TC.pcts(T.c), L = 16, R = w - 16, bh = Math.min(96, h * 0.4), y = (h - bh) / 2 - 22; let x = L, s = `<svg viewBox="0 0 ${w} ${h}" class="tot-g" role="img" aria-label="Percent bar">`;
    if (n) T.ch.forEach((c, i) => {
        const bw = T.c[i] / n * (R - L); if (!bw) return;
        s += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${TC.COLS[i]}"/>`;
        if (bw > 44) { const fs = Math.min(28, bw / 5); s += `<text x="${x + bw / 2}" y="${y + bh / 2 - 3}" class="tv" style="font-size:${fs}px" text-anchor="middle">${esc(c.n)}</text><text x="${x + bw / 2}" y="${y + bh / 2 + fs}" class="tv" style="font-size:${fs}px" text-anchor="middle">${pc[i]}%</text>`; }
        x += bw;
    });
    for (let p = 0; p <= 100; p += 10) { const tx = L + p / 100 * (R - L); s += `<line x1="${tx}" x2="${tx}" y1="${y + bh + 6}" y2="${y + bh + (p % 50 ? 16 : 26)}" class="gl2"/>` + (p % 50 ? "" : `<text x="${tx}" y="${y + bh + 50}" class="gt" text-anchor="${p === 0 ? "start" : p === 100 ? "end" : "middle"}">${p}%</text>`); }
    return s + `<rect x="${L}" y="${y}" width="${R - L}" height="${bh}" rx="10" fill="none" class="gl2"/></svg>`;
}
function pictG(T, w, h) {
    const max = Math.max(1, ...T.c), per = max > 40 ? Math.ceil(max / 40) : 1, rows = T.ch.length, rh = (h - 30) / rows, L = 118, lines = Math.max(1, Math.ceil(max / per / 10));
    const cell = Math.min((rh - 8) / lines / 1.12, (w - L - 8) / 10 / 1.12); let s = `<svg viewBox="0 0 ${w} ${h}" class="tot-g" role="img" aria-label="Picture graph">`;
    T.ch.forEach((c, i) => {
        const y = 4 + rh * i, k = Math.ceil(T.c[i] / per), body = TC.ICONS[c.i] || `<circle cx="12" cy="12" r="8"/>`;
        s += `<text x="0" y="${y + rh / 2 + 3}" class="gn">${esc(c.n)}</text><text x="0" y="${y + rh / 2 + 26}" class="gt">${T.c[i]}</text>`;
        for (let j = 0; j < k; j++) { const col = j % 10, row = Math.floor(j / 10), x = L + col * cell * 1.12, yy = y + (rh - lines * cell * 1.12) / 2 + row * cell * 1.12;
            s += `<g transform="translate(${x} ${yy}) scale(${cell / 24 * 0.9})" style="color:${TC.COLS[i]}" class="pi" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g>`; }
    });
    return s + `<text x="${w - 4}" y="${h - 4}" class="gt" text-anchor="end">Each picture is ${per === 1 ? "1 student" : per + " students"}</text></svg>`;
}
function gridG(T, w, h) {
    const pc = TC.pcts(T.c), side = Math.min(w, h - 34), cs = side / 10, x0 = (w - side) / 2; let s = `<svg viewBox="0 0 ${w} ${h}" class="tot-g" role="img" aria-label="Out of 100 grid">`, k = 0, ci = 0, acc = pc[0];
    for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
        while (k >= acc && ci < pc.length - 1) { ci++; acc += pc[ci]; }
        s += `<rect x="${x0 + c * cs + 2.5}" y="${r * cs + 2.5}" width="${cs - 5}" height="${cs - 5}" rx="${cs * 0.2}" fill="${TC.total(T) ? TC.COLS[ci] : "none"}" class="${TC.total(T) ? "" : "gl2"}"/>`; k++;
    }
    return s + `<text x="${w / 2}" y="${h - 6}" class="gt" text-anchor="middle">${esc(T.ch.map((c, i) => c.n + " " + pc[i]).join(" · "))} out of 100</text></svg>`;
}
const GRAPH = { bar: [barG, 560, 330], pie: [pieG, 400, 330], tape: [tapeG, 560, 300], pict: [pictG, 560, 330], grid: [gridG, 400, 370] };

/* ---------- hosting: Chromebook rooms and Card check, on the Remote only ---------- */
const HOST = { code: "", unsubP: null, unsubC: null, cards: null, entries: [], wrote: "", timer: 0, roomSig: "", making: false };
function newCode() { return String(100000 + Math.floor(Math.random() * 900000)); }

/** ctx: { shell, h, btn, st, save, s, txt, clear, stepper, M, api } from js/manipPanels.js */
export function makeTot(k, ctx) {
    const { h, btn, clear } = ctx;
    const st = () => ctx.st(k), save = ctx.save, A = () => ctx.api();
    const p = ctx.shell(k);
    p.root.classList.add("tot");
    let lastAt = 0, flash = -1, flashT = 0, tick = 0;

    const mode = () => { const a = A(); return a && a.find ? a.find.mode() : "board"; };
    const onBoard = () => { const m = mode(); return m === "board" || (A().tv && A().tv()); };
    // the sub page runs on the board itself, so its controls are in front of the class: no answers and no hidden counts there
    const guest = () => /^sub/.test(mode());
    const isHost = () => { const a = A(); return !!(a && a.host && a.host()); };
    const cap = () => { const a = A(), r = a && a.rosters ? a.rosters() : null, per = a && a.S ? a.S.period : ""; return (r && r[per] && r[per].length) || 0; };
    const per = () => (A() && A().S ? A().S.period : "");
    const now = () => (A() && A().now ? A().now() : Date.now());

    /* ---- the stage: what the class sees ---- */
    const stage = h("div", "tot-stage"); p.main.appendChild(stage);
    const head = h("div", "tot-head"), kick = h("p", "tot-kick"), qh = h("h4", "tot-q"), pills = h("div", "tot-pills");
    const hl = h("div", "tot-hl"); hl.append(kick, qh); head.append(hl, pills);
    const body = h("div", "tot-body"), foot = h("div", "tot-foot");
    stage.append(head, body, foot);

    /* ---- the side: the teacher's controls ---- */
    const side = p.side;
    side.classList.add("tot-side");

    function vote(i) {
        const T = st(), t = now();
        const why = TC.tap(T, i, t, lastAt, cap());
        if (why === "wait") { p.say("One at a time. Wait a moment, then tap.", "amber"); return; }
        if (why === "full") { p.say("Everyone is in: " + TC.total(T) + " of " + cap() + ".", "amber"); return; }
        if (why) return;
        lastAt = t; flash = i; clearTimeout(flashT); flashT = setTimeout(() => { flash = -1; p.sync(); }, TC.LOCK_MS);
        save();
    }

    function drawStage(T) {
        const board = onBoard(), n = TC.total(T), c = cap();
        stage.dataset.st = T.st; stage.dataset.how = T.how; stage.dataset.k = String(T.ch.length);
        kick.textContent = T.st === "res" ? "Bell ringer · This or That" : "This or That · walk-in vote";
        qh.textContent = T.q;
        clear(pills); clear(body); clear(foot);
        const bt = TC.bellAt(A().bells ? A().bells() : null, per(), now());
        if (T.st === "vote" && T.bell && bt > now()) { const b = h("span", "tot-pill"); b.innerHTML = raw(BELL) + "Bell in <b>" + mmss(bt - now()) + "</b>"; pills.appendChild(b); }
        if (T.st === "res") { const b = h("span", "tot-pill"); b.textContent = n + " voted"; pills.appendChild(b); }
        if (T.st === "res") { drawResults(T, board); return; }

        const cards = h("div", "tot-cards");
        T.ch.forEach((c2, i) => {
            if (i) cards.appendChild(h("span", "tot-or", "or"));
            const b = h("button", "tot-card"); b.type = "button"; b.style.setProperty("--c", TC.COLS[i]);
            const tappable = T.st === "vote" && T.how === "board" && board;
            b.disabled = !tappable || (lastAt && now() - lastAt < TC.LOCK_MS && flash !== i);
            if (flash === i) b.classList.add("got");
            const sub = T.st !== "vote" ? "Voting opens soon" : T.how === "board" ? (flash === i ? "" : "Tap to vote") : T.how === "card" ? "Hold up card " + TC.CARD_L[i] : "Vote on your Chromebook";
            b.innerHTML = (T.how === "card" ? `<span class="tot-cl">${TC.CARD_L[i]}</span>` : "") + `<span class="tot-icw">${icOf(c2)}</span><b class="tot-cn">${esc(c2.n)}</b>`
                + (flash === i ? `<span class="tot-got">${raw(CHECK)}Got it. Next person</span>` : `<span class="tot-sub">${sub}</span>`);
            if (!T.hide && T.st === "vote") { const m = Math.max(1, ...T.c); const bar = h("span", "tot-live"); bar.innerHTML = `<i style="width:${Math.round(T.c[i] / m * 100)}%"></i><b>${T.c[i]}</b>`; b.appendChild(bar); }
            b.onclick = (e) => { e.stopPropagation(); if (tappable) vote(i); };
            b.setAttribute("aria-label", c2.n + (tappable ? ", tap to vote" : ""));
            cards.appendChild(b);
        });
        body.appendChild(cards);

        if (T.st === "vote" && T.how === "cb") {
            const j = h("div", "tot-join");
            j.innerHTML = `<span>Go to <b>${esc(joinHost())}</b></span><span class="tot-code">${T.code ? esc(T.code.slice(0, 3) + " " + T.code.slice(3)) : "…"}</span>`;
            body.appendChild(j);
        }
        // the count, and when the results show
        const inn = T.how === "board" ? n : T.inn, of = T.how === "board" ? c : T.of;
        const ring = h("span", "tot-ring"); const fr = of ? Math.min(1, inn / of) : 0;
        ring.innerHTML = `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="rt"/><circle cx="18" cy="18" r="15" class="rf" style="stroke-dasharray:${(fr * 94.25).toFixed(1)} 94.25"/></svg><b>${inn}</b>`;
        const cnt = h("div", "tot-cnt"); cnt.innerHTML = `<b>${T.st === "vote" ? inn + (of ? " of " + of : "") + " in" : "Not open yet"}</b><span>${T.how === "board" ? "One tap each, on your way in." : T.how === "card" ? "Hold up one card each." : "One vote each, by name."}</span>`;
        const when = h("span", "tot-when");
        when.innerHTML = raw(T.hide ? LOCK : EYE) + (T.hide ? (T.bell && bt > now() ? "Results show at the bell" : "Results show when your teacher is ready") : "Live results");
        foot.append(ring, cnt, when);
    }

    function drawResults(T, board) {
        const other = TC.otherPeriod(T, today(now())), qs = TC.questions(T, other), n = TC.total(T);
        const g = h("section", "tot-gcard"), gl = h("div", "tot-glab");
        const name = (TC.GRAPHS.find((x) => x[0] === T.g) || TC.GRAPHS[0])[1];
        gl.innerHTML = `<span class="tot-sl">${esc(name)}${T.g === "tape" || T.g === "grid" || T.g === "pie" ? "" : " graph"}</span><span class="tot-leg">${T.ch.map((c, i) => `<i style="background:${TC.COLS[i]}"></i>${esc(c.n)} <b>${T.c[i]}</b>`).join("")}</span>`;
        const [fn, w, hh] = GRAPH[T.g] || GRAPH.bar;
        const gw = h("div", "tot-gw"); gw.innerHTML = n ? fn(T, w, hh) : `<p class="tot-empty">No votes came in.</p>`;
        g.append(gl, gw);
        const qc = h("section", "tot-qcard"); qc.appendChild(h("p", "tot-sl", qs.length ? "Answer on your paper · " + qs.length + (qs.length === 1 ? " question" : " questions") : "Questions"));
        const ol = h("ol", "tot-qs" + (qs.length > 4 ? " many" : ""));
        qs.forEach((q, i) => { const li = h("li"); li.innerHTML = `<span class="tot-qn">${i + 1}</span><div><p class="tot-qq">${esc(q.q)}</p>${T.sa[i] ? `<p class="tot-qa">${esc(q.a)}</p>` : ""}</div>`; ol.appendChild(li); });
        if (!qs.length) qc.appendChild(h("p", "tot-empty", "Questions show once votes are in."));
        qc.appendChild(ol);
        body.classList.add("res"); body.append(g, qc);
        stage.dataset.q = String(qs.length);
    }

    /* ---- the side, by stage ---- */
    function chips(list, cur, set, cls) {
        const row = h("div", "mt-row " + (cls || ""));
        list.forEach(([v, lab]) => { const b = btn(esc(lab), "mt-chip", () => { const T = st(); if (set(T, v) !== false) save(); }); b.setAttribute("aria-pressed", String(cur === v)); row.appendChild(b); });
        return row;
    }
    function sw(lab, on, fn) {
        const b = btn(`<span class="tot-swl">${esc(lab)}</span><i class="tot-sw" aria-hidden="true"></i>`, "tot-swb", () => { const T = st(); fn(T); save(); });
        b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(!!on)); return b;
    }
    function lab(t) { return h("p", "tot-sh", t); }

    function sideSetup(T) {
        // question and choices
        side.appendChild(lab("Question"));
        const qi = h("input", "mt-in tot-qin"); qi.type = "text"; qi.maxLength = 80; qi.value = T.q; qi.setAttribute("aria-label", "Question");
        qi.onchange = () => { const v = qi.value.trim(); if (v && v !== st().q) { st().q = v; save(); } };
        side.appendChild(qi);
        const chl = h("div", "tot-chs");
        T.ch.forEach((c, i) => {
            const r = h("div", "tot-chr"); r.style.setProperty("--c", TC.COLS[i]);
            const ib = btn(icOf(c, "tot-ic"), "tot-icb", () => { const C = st().ch[i], keys = [""].concat(TC.ICON_KEYS), j = (keys.indexOf(C.i) + 1) % keys.length; C.i = keys[j]; save(); }, "Change the picture for " + c.n);
            const ci = h("input", "mt-in tot-cin"); ci.type = "text"; ci.maxLength = 24; ci.value = c.n; ci.setAttribute("aria-label", "Choice " + (i + 1));
            ci.onchange = () => { const v = ci.value.trim(); const T2 = st(); if (v && v !== T2.ch[i].n) { T2.ch[i].n = v; save(); } else ci.value = T2.ch[i].n; };
            r.append(ib, ci);
            if (T.ch.length > 2) r.appendChild(btn("×", "tot-x", () => { const T2 = st(); TC.setChoices(T2, T2.ch.filter((_, j) => j !== i)); save(); }, "Take out " + c.n));
            chl.appendChild(r);
        });
        side.appendChild(chl);
        const row = h("div", "mt-row");
        if (T.ch.length < TC.TOT_MAX) row.appendChild(btn("+ Choice", "", () => { const T2 = st(); TC.setChoices(T2, T2.ch.concat([{ n: "Choice " + (T2.ch.length + 1), i: "" }])); save(); }, "Add a choice"));
        const ideas = h("select", "mt-in tot-ideas"); ideas.setAttribute("aria-label", "Ready ideas");
        ideas.appendChild(new Option("Ideas: " + TC.IDEAS.length + " ready", ""));
        TC.IDEAS.forEach((r, i) => ideas.appendChild(new Option(TC.ideaQ(r), String(i))));
        ideas.onchange = () => { const r = TC.IDEAS[+ideas.value]; if (!r) return; const T2 = st(); T2.q = TC.ideaQ(r); TC.setChoices(T2, TC.ideaCh(r)); save(); };
        row.appendChild(ideas); side.appendChild(row);

        // how students vote
        side.appendChild(lab("How students vote"));
        side.appendChild(chips(TC.HOWS, T.how, (T2, v) => { if (T2.how === v) return false; T2.how = v; }, "tot-how"));
        const c = cap();
        side.appendChild(h("p", "tot-note", T.how === "board" ? "One tap each. The board waits 2 seconds between taps" + (c ? " and stops at " + c + ", your class size." : ". Add names to this period on Rosters to stop it at your class size.")
            : T.how === "cb" ? "Students go to " + joinHost() + " and type the code on the board, then pick their name. One vote per name. Keep this Remote open while they vote."
            : "Open Card check on your phone. Card A is " + T.ch[0].n + ", B is " + T.ch[1].n + (T.ch[2] ? ", C is " + T.ch[2].n : "") + (T.ch[3] ? ", D is " + T.ch[3].n : "") + ". Keep this Remote open while you scan."));
        if (T.how === "cb" && !isHost()) side.appendChild(h("p", "tot-note warn", "Chromebook votes need the Remote, signed in. Open the Remote to run it."));
        if (T.how === "card") { const a = h("a", "mt-b tot-link", "Open Card check"); a.href = "cards.html"; a.target = "_blank"; a.rel = "noopener"; side.appendChild(a); }
        side.appendChild(sw("Hide results until I show them", T.hide, (T2) => { T2.hide = T2.hide ? 0 : 1; }));
        const hasBell = !!TC.bellAt(A().bells ? A().bells() : null, per(), now());
        side.appendChild(sw("Show them at the bell", T.bell, (T2) => { T2.bell = T2.bell ? 0 : 1; }));
        if (T.bell && !hasBell) side.appendChild(h("p", "tot-note", "No bell time for this period today, so they show when you tap Show results."));

        sideQuestions(T);
        const go = btn("Start the vote", "mt-go tot-start", () => {
            const T2 = st(); if (T2.how === "cb" && !isHost()) { p.say("Open the Remote, signed in, to run a Chromebook vote.", "amber"); return; }
            TC.startVote(T2, per(), now()); lastAt = 0; save();
        }, "Start the vote");
        side.appendChild(go);
    }
    function sideQuestions(T) {
        side.appendChild(lab("Graph"));
        const gr = h("div", "tot-graphs");
        TC.GRAPHS.forEach(([v, l]) => { const b = btn(`<span class="tot-gi">${graphIcon(v)}</span><span>${esc(l)}</span>`, "mt-chip tot-gb", () => { const T2 = st(); if (T2.g === v) return; T2.g = v; save(); }, l); b.setAttribute("aria-pressed", String(T.g === v)); gr.appendChild(b); });
        side.appendChild(gr);
        side.appendChild(lab("Bell ringer questions"));
        const r = h("div", "mt-row");
        const step = ctx.stepper("Questions", () => st().nq, (v) => { st().nq = v; save(); }, 1, 6); step.refresh(); r.appendChild(step);
        side.appendChild(r);
        side.appendChild(chips(TC.LEVELS, T.lv, (T2, v) => { if (T2.lv === v) return false; T2.lv = v; }, "tot-lv"));
        const other = TC.otherPeriod(T, today(now()));
        const kr = h("div", "mt-row tot-kinds");
        TC.KINDS.forEach(([v, l]) => {
            const ok = TC.kindOk(T, v, other) || v === "cmp";
            const b = btn((T.ks.includes(v) ? "✓ " : "") + esc(l), "mt-chip", () => { const T2 = st(); const on = T2.ks.includes(v); if (on && T2.ks.length === 1) { p.say("Keep at least one kind of question.", "amber"); return; } T2.ks = on ? T2.ks.filter((x) => x !== v) : T2.ks.concat([v]); save(); }, l);
            b.setAttribute("aria-pressed", String(T.ks.includes(v))); if (!TC.kindOk(T, v, other)) { b.classList.add("tot-later"); b.title = v === "or" ? "Needs 3 or more choices" : "Shows once another period has voted on this question today"; }
            if (ok || v === "or") kr.appendChild(b);
        });
        side.appendChild(kr);
        const pr = h("label", "tot-pop"); pr.appendChild(h("span", "", "Predict for"));
        const pi = h("input", "mt-in"); pi.type = "number"; pi.min = "10"; pi.max = "100000"; pi.value = String(T.pop); pi.setAttribute("aria-label", "Predict for how many students");
        pi.onchange = () => { const v = Math.round(+pi.value); if (v >= 10 && v <= 100000) { st().pop = v; save(); } else pi.value = String(st().pop); };
        pr.append(pi, h("span", "", "students")); side.appendChild(pr);
    }
    function sideVote(T) {
        const n = TC.total(T), c = cap();
        const secret = T.hide && guest();
        const head2 = h("div", "tot-live2"); head2.innerHTML = `<b>${T.how === "board" ? n + (c ? " of " + c : "") : T.inn + (T.of ? " of " + T.of : "")}</b> voted` + (T.hide ? (secret ? "<span>The counts stay hidden until you show the results</span>" : "<span>Only you see these counts</span>") : "");
        side.appendChild(head2);
        if (T.how === "cb") side.appendChild(h("p", "tot-note", T.code ? "Code " + T.code + " at " + joinHost() + "." + (isHost() ? "" : " Open the Remote to count Chromebook votes.") : "Opening the room…"));
        if (T.how === "card") { side.appendChild(h("p", "tot-note", "Scan the cards with Card check on your phone. A is " + T.ch[0].n + ", B is " + T.ch[1].n + (T.ch[2] ? ", C " + T.ch[2].n : "") + (T.ch[3] ? ", D " + T.ch[3].n : "") + ".")); const a = h("a", "mt-b tot-link", "Open Card check"); a.href = "cards.html"; a.target = "_blank"; a.rel = "noopener"; side.appendChild(a); }
        if (HOST.extra && T.how === "card") side.appendChild(h("p", "tot-note warn", HOST.extra));
        const m = Math.max(1, ...T.c), rows = h("div", "tot-rows");
        T.ch.forEach((ch, i) => {
            const r = h("div", "tot-row"); r.style.setProperty("--c", TC.COLS[i]);
            r.innerHTML = `<span class="tot-rn">${icOf(ch)}<b>${esc(ch.n)}</b></span>` + (secret ? `<span class="tot-rb"></span>` : `<span class="tot-rb"><i style="width:${Math.round(T.c[i] / m * 100)}%"></i></span><b class="tot-rv">${T.c[i]}</b>`);
            if (T.how === "board") r.appendChild(btn("+1", "tot-p1", () => { if (TC.addOne(st(), i)) save(); }, "Add a vote for " + ch.n));
            rows.appendChild(r);
        });
        side.appendChild(rows);
        const r2 = h("div", "mt-row");
        if (T.how === "board") { const u = btn("Undo last tap", "", () => { const j = TC.undoLast(st()); if (j >= 0) { p.say("Took one away from " + st().ch[j].n + "."); save(); } }, "Take back the last vote"); u.disabled = !T.log.length; r2.appendChild(u); }
        r2.appendChild(btn("Back to setup", "", () => { TC.backToSetup(st()); save(); }, "Stop the vote and go back to setup"));
        side.appendChild(r2);
        side.appendChild(sw("Show live counts on the board", !T.hide, (T2) => { T2.hide = T2.hide ? 0 : 1; }));
        side.appendChild(btn("Show results", "mt-go tot-start", () => { const T2 = st(); showNow(T2); save(); }, "Close the vote and show the graph and questions"));
    }
    function sideResults(T) {
        const other = TC.otherPeriod(T, today(now())), qs = TC.questions(T, other);
        sideQuestions(T);
        side.appendChild(lab("Answers"));
        const ol = h("div", "tot-arows");
        qs.forEach((q, i) => {
            const r = h("div", "tot-arow"); r.innerHTML = `<span class="tot-qn">${i + 1}</span><div><p>${esc(q.q)}</p>${guest() && !T.sa[i] ? "" : `<p class="tot-qa">${esc(q.a)}</p>`}</div>`;
            const b = btn(T.sa[i] ? "Shown" : "Show", "tot-sbtn", () => { const T2 = st(); T2.sa[i] = !T2.sa[i]; save(); }, (T.sa[i] ? "Hide" : "Show") + " answer " + (i + 1) + " on the board");
            b.setAttribute("aria-pressed", String(!!T.sa[i])); r.appendChild(b); ol.appendChild(r);
        });
        side.appendChild(ol);
        side.appendChild(h("p", "tot-note", "Kept for today as counts only, no names. A later period can compare with this one."));
        const r2 = h("div", "mt-row");
        r2.appendChild(btn("Reopen votes", "", () => { TC.reopen(st()); save(); }, "Open the vote again"));
        r2.appendChild(btn("New vote", "", () => { TC.backToSetup(st()); save(); }, "Set up a new vote"));
        side.appendChild(r2);
        const all = qs.length && qs.every((_, i) => T.sa[i]);
        side.appendChild(btn(all ? "Hide all answers" : "Show all answers", "mt-go tot-start", () => { const T2 = st(); qs.forEach((_, i) => { T2.sa[i] = !all; }); save(); }, all ? "Hide every answer" : "Show every answer on the board"));
    }
    function showNow(T) {
        if (T.how !== "board") hostPull(T);   // the latest counts first
        TC.showResults(T, today(now()));
    }

    p.sync = () => {
        const T = st(), board = onBoard();
        p.root.classList.toggle("tot-bd", board);
        drawStage(T);
        clear(side);
        if (!board) { if (T.st === "set") sideSetup(T); else if (T.st === "vote") sideVote(T); else sideResults(T); side.appendChild(p.note); }
        else stage.appendChild(p.note);
        document.body.classList.toggle("tot-cards", T.st === "vote" && T.how === "card");
        host(T);
        clearInterval(tick);
        // the bell countdown and the auto-show; the lock's countdown redraws through flashT
        if (T.st === "vote") tick = setInterval(() => {
            const T2 = st(), bt = TC.bellAt(A().bells ? A().bells() : null, per(), now());
            if (T2.st !== "vote") { clearInterval(tick); return; }
            if (T2.bell && bt && T2.t0 && T2.t0 < bt && now() >= bt && (board || isHost())) { showNow(T2); save(); return; }
            if (T2.bell && bt > now()) { const pl = pills.querySelector(".tot-pill b"); if (pl) pl.textContent = mmss(bt - now()); }
        }, 1000);
    };

    /* ---- the Remote hosts Chromebook rooms and reads Card check ---- */
    function hostPull(T) {
        if (!isHost()) return;   // only the Remote that hosts has the Chromebook entries and the card counts
        if (T.how === "cb") { const t = tally(T); T.c = t.c; T.inn = t.inn; }
        if (T.how === "card" && HOST.cards) { T.c = T.ch.map((_, i) => HOST.cards.n[i] || 0); T.inn = HOST.cards.in; T.of = HOST.cards.of; }
    }
    function tally(T) {
        const best = {};
        // one vote per name; with no class list for the period, one per Chromebook
        HOST.entries.forEach((e) => { const d = e.data || {}, a = d.a; if (!a || a.q !== "tot") return; const i = +a.t; if (!(i >= 0 && i < T.ch.length)) return; const key = Number.isInteger(d.ni) && d.ni >= 0 ? String(d.ni) : "u" + e.id; if (!best[key] || (+a.n || 0) > best[key].n) best[key] = { n: +a.n || 0, i }; });
        const c = T.ch.map(() => 0); Object.keys(best).forEach((key) => { c[best[key].i]++; });
        return { c, inn: Object.keys(best).length, taken: Object.keys(best).filter((x) => x[0] !== "u").map((x) => +x) };
    }
    function pushCounts() {
        clearTimeout(HOST.timer);
        HOST.timer = setTimeout(() => {
            const T = st(); if (T.st !== "vote") return;
            const before = JSON.stringify([T.c, T.inn, T.of]); hostPull(T);
            if (JSON.stringify([T.c, T.inn, T.of]) !== before) save();
            if (T.how === "cb" && T.code) { const t = tally(T), sig = t.taken.sort((a, b) => a - b).join(","); if (sig !== HOST.roomSig) { HOST.roomSig = sig; roomSave(T, "play", t.taken); } }
        }, 500);
    }
    function roomDoc(T, status, taken) {
        const a = A(), r = a.rosters ? a.rosters() : {}, names = ((r && r[T.per || per()]) || []).slice(0, 60).map((x) => String(x).slice(0, 24));
        return { owner: a.store().rooms.uid(), kind: "tot", status, q: T.q, ch: T.ch.map((c) => c.n), ic: T.ch.map((c) => c.i || ""), per: T.per || per(), names, taken: taken || [], at: Date.now() };
    }
    function roomSave(T, status, taken) { try { A().store().rooms.save("rooms/" + T.code, roomDoc(T, status, taken)).catch(() => {}); } catch (e) { /* no rooms here */ } }
    async function roomMake(T) {
        if (HOST.making) return; HOST.making = true;
        try {
            const R = A().store().rooms; let code = "";
            for (let i = 0; i < 6 && !code; i++) { const c = newCode(); try { if (!(await R.get("rooms/" + c))) code = c; } catch (e) { /* try another */ } }
            if (!code) { p.say("Couldn't open a room for the Chromebooks. Try again.", "amber"); return; }
            const T2 = st(); if (T2.st !== "vote" || T2.how !== "cb" || T2.code) return;
            T2.code = code; HOST.roomSig = ""; await R.save("rooms/" + code, roomDoc(T2, "play", [])); save();
        } catch (e) { p.say("Couldn't reach the Chromebooks (" + ((e && e.code) || "connection") + ").", "amber"); }
        finally { HOST.making = false; }
    }
    async function roomClose(code) {
        try { const R = A().store().rooms; await R.clear("rooms/" + code + "/p"); await R.del("rooms/" + code); } catch (e) { /* already gone */ }
    }
    function host(T) {
        if (!isHost()) { stopHost(); return; }
        // Chromebooks
        if (T.how === "cb" && T.st === "vote" && !T.code) roomMake(T);
        const want = T.how === "cb" && T.code && (T.st === "vote" || T.st === "res") ? T.code : "";
        if (HOST.code && HOST.code !== want) { if (HOST.unsubP) HOST.unsubP(); HOST.unsubP = null; const old = HOST.code; HOST.code = ""; HOST.entries = []; if (!want) roomClose(old); }
        if (want && !HOST.unsubP) {
            HOST.code = want; HOST.roomSig = "";
            HOST.unsubP = A().store().rooms.watchAll("rooms/" + want + "/p", (docs) => { HOST.entries = docs; if (st().st === "vote") pushCounts(); }, () => {});
        }
        if (want) { const s2 = T.st === "vote" ? "play" : "done"; if (HOST.status !== s2) { HOST.status = s2; roomSave(T, s2, tally(T).taken); } } else HOST.status = "";
        // Card check
        const cardOn = T.how === "card" && T.st === "vote";
        if (cardOn && !HOST.unsubC) HOST.unsubC = A().store().watch("board/cards", (snap) => {
            if (snap.pending) return; const d = snap.exists ? snap.data : null;
            HOST.cards = d && d.on && Array.isArray(d.n) ? { n: d.n.map((v) => Math.max(0, Math.round(+v || 0))), in: Math.max(0, Math.round(+d.in || 0)), of: Math.max(0, Math.round(+d.of || 0)) } : null;
            const k2 = st().ch.length, extra = HOST.cards ? HOST.cards.n.slice(k2).reduce((a, x) => a + x, 0) : 0;
            HOST.extra = extra ? extra + (extra === 1 ? " card shows" : " cards show") + " a letter past " + TC.CARD_L[k2 - 1] + ", and isn't counted." : "";
            pushCounts();
        }, () => {});
        if (!cardOn && HOST.unsubC) { HOST.unsubC(); HOST.unsubC = null; HOST.cards = null; HOST.extra = ""; }
    }
    function stopHost() { if (HOST.unsubP) HOST.unsubP(); if (HOST.unsubC) HOST.unsubC(); HOST.unsubP = HOST.unsubC = null; HOST.code = ""; HOST.entries = []; HOST.cards = null; }
    return p;
}

function graphIcon(v) {
    const d = { bar: '<path d="M4 20V10M10 20V5M16 20v-7M2.5 20h19"/>', pie: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 6"/>', tape: '<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M10 8v8M16 8v8"/>',
        pict: '<circle cx="6" cy="8" r="2"/><circle cx="12" cy="8" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="6" cy="16" r="2"/><circle cx="12" cy="16" r="2"/>', grid: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>' }[v] || "";
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}
