/* The story graph panel (Math tools, "story"), for 8.F.3 and 8.F.5: a walk told three ways at once.
   A story in words ("Sam walks away from home slowly for 3 seconds, then stands still..."), a walker on a path from
   home, and the distance-time graph. Each piece of the trip is one straight part of the graph: walking away goes up,
   standing still is flat, walking back goes down, and walking quickly is steeper. Play walks the trip and draws the
   graph as it goes; "Hide the graph" lets the class sketch it first. "Match a story" shows a story and three graphs
   that are close; the class picks the one that fits.
   The model is in js/manipCore.js (storyDefault, sgPoints, sgAt, sgWords, sgStory, sgShape, sgLinear, sgSet, sgAdd,
   sgRemove, sgStart, sgNewMatch); the state is S.tools.mt.story. Play and the picked piece stay on this screen. */

const PW = 500, PH = 76, P0 = 58, P1 = 470, PY = 50;                   // the path from home
const GW = 330, GH = 262, GX = 40, GY = 222, GLW = 270, GLH = 196;     // the graph: origin at (GX, GY)
const ICON = {
    up: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 16 L17 4" /></svg>',
    flat: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10 H17" /></svg>',
    down: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4 L17 16" /></svg>',
    play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4 L16 10 L6 16 Z" /></svg>',
    stop: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5 H15 V15 H5 Z" /></svg>',
    plus: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4 V16 M4 10 H16" /></svg>',
    del: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5 L15 15 M15 5 L5 15" /></svg>',
};
const kindOf = (v) => (v > 0 ? "up" : v < 0 ? "down" : "flat");

/** ctx: { shell, h, btn, st, save, s, txt, svgPt, drag, clear, grid, stepper, M } from js/manipPanels.js */
export function makeStory(k, ctx) {
    const { h, btn, s, txt, clear, M } = ctx;
    const st = () => ctx.st(k), save = ctx.save;
    const p = ctx.shell(k);
    let sel = 0, play = null, played = "";          // this screen only: the picked piece, a walk in progress, the trip last played

    /* ---- the main side: the story, the path, the graph ---- */
    const story = h("div", "sg-story"), sq = h("p", "sg-sq"), sBody = h("p", "sg-sb");
    story.append(sq, sBody);
    const path = s("svg", { viewBox: "0 0 " + PW + " " + PH, class: "mt-svg sg-path", role: "img" });
    const graph = s("svg", { viewBox: "0 0 " + GW + " " + GH, class: "mt-svg sg-graph", role: "img" });
    const minis = h("div", "sg-minis");
    const miniSv = [0, 1, 2].map((i) => {
        const b = h("button", "sg-mini"); b.type = "button"; b.setAttribute("aria-label", "Graph " + "ABC"[i]);
        const sv = s("svg", { viewBox: "0 0 " + GW + " " + GH, class: "mt-svg", role: "img" }); b.append(h("b", "sg-ml", "ABC"[i]), sv);
        b.onclick = (e) => { e.stopPropagation(); pickMatch(i); };
        minis.appendChild(b); return { b, sv };
    });
    p.main.append(story, path, graph, minis);

    /* ---- the side ---- */
    const seg = h("div", "mt-row mt-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "What to do");
    const mode = (m) => () => { const S = st(); if (S.m === m) return; S.m = m; if (m === "match" && !S.mq) M.sgNewMatch(S); stop(); p.say(""); save(); };
    const bBuild = btn("Build a trip", "mt-chip", mode("build"), "Build a walk and see its graph"), bMatch = btn("Match a story", "mt-chip", mode("match"), "Pick the graph that fits a story");
    seg.append(bBuild, bMatch);

    /* build: the pieces, then the picked piece's controls */
    const pieces = h("div", "mt-row sg-pcs"); pieces.setAttribute("role", "group"); pieces.setAttribute("aria-label", "Pieces of the trip");
    const ed = h("div", "sg-ed"), edH = h("p", "sg-edh");
    const dirRow = h("div", "mt-row mt-seg"); dirRow.setAttribute("role", "group"); dirRow.setAttribute("aria-label", "Which way");
    const setV = (sign) => () => { const S = st(), cur = (S.ps[sel] || [0, 0])[1], sp = Math.abs(cur) || 1, why = M.sgSet(S, sel, "v", sign * sp); if (why) { p.say(why, "amber"); return; } stop(); p.say(""); save(); };
    const bAway = btn(ICON.up + "<span>Away</span>", "mt-chip sg-dir up", setV(1), "Walk away from home"),
        bStill = btn(ICON.flat + "<span>Still</span>", "mt-chip sg-dir flat", setV(0), "Stand still"),
        bBack = btn(ICON.down + "<span>Back</span>", "mt-chip sg-dir down", setV(-1), "Walk back toward home");
    dirRow.append(bAway, bStill, bBack);
    const spRow = h("div", "mt-row mt-seg"); spRow.setAttribute("role", "group"); spRow.setAttribute("aria-label", "How fast");
    const setSp = (n) => () => { const S = st(), cur = (S.ps[sel] || [0, 0])[1]; if (!cur) return; const why = M.sgSet(S, sel, "v", Math.sign(cur) * n); if (why) { p.say(why, "amber"); return; } stop(); p.say(""); save(); };
    const bSlow = btn("Slowly", "mt-chip", setSp(1), "1 meter each second"), bFast = btn("Quickly", "mt-chip", setSp(2), "2 meters each second");
    spRow.append(bSlow, bFast);
    const tRow = h("div", "mt-row");
    const sT = ctx.stepper("Seconds", () => (st().ps[sel] || [1])[0], (v) => { const why = M.sgSet(st(), sel, "dt", v); if (why) { p.say(why, "amber"); return; } stop(); p.say(""); save(); }, 1, 4);
    const bDel = btn(ICON.del + "<span>Remove</span>", "sg-del", () => { const S = st(), why = M.sgRemove(S, sel); if (why) { p.say(why, "amber"); return; } sel = Math.max(0, sel - 1); stop(); p.say(""); save(); }, "Remove this piece");
    tRow.append(sT, bDel);
    ed.append(edH, dirRow, spRow, tRow);
    const fact = h("div", "sg-fact"), factH = h("b"), factW = h("span"), lin = h("span", "sg-lin"); fact.append(factH, factW, lin);
    const tripRow = h("div", "mt-row");
    const bAdd = btn(ICON.plus + "<span>Add a piece</span>", "", () => { const S = st(), why = M.sgAdd(S); if (why) { p.say(why, "amber"); return; } sel = S.ps.length - 1; stop(); p.say(""); save(); }, "Add a piece to the end of the trip");
    const sStart = ctx.stepper("Start", () => st().d0, (v) => { const why = M.sgStart(st(), v); if (why) { p.say(why, "amber"); return; } stop(); p.say(""); save(); }, 0, M.SG_MAXD);
    sStart.title = "How far from home the walk starts, in meters";
    tripRow.append(bAdd, sStart);
    const playRow = h("div", "mt-row");
    const bPlay = btn(ICON.play + "<span>Play</span>", "mt-go sg-play", () => (play ? stop(true) : go()), "Walk the trip and draw the graph");
    const tHide = btn("Hide the graph", "mt-chip mt-ans", () => { const S = st(); S.hg = !S.hg; played = ""; stop(); save(); }, "Hide the graph so the class sketches it first; Play draws it");
    playRow.append(bPlay, tHide, btn("Start over", "", () => { Object.assign(st(), M.mtDefault(k), { m: "build" }); sel = 0; played = ""; stop(); p.say(""); save(); }, "Back to the first trip"));
    const buildBox = h("div", "sg-box"); buildBox.append(pieces, ed, fact, tripRow, playRow);

    /* match */
    const verdict = h("p", "sg-verdict"); verdict.setAttribute("role", "status");
    const pickMatch = (i) => { const S = st(); if (S.m !== "match" || !S.mq) return; S.pk = i; p.say(""); save(); };   // the three graphs are the buttons
    const matchBox = h("div", "sg-box"); matchBox.append(verdict, (() => { const r = h("div", "mt-row"); r.append(btn("New story", "", () => { M.sgNewMatch(st()); p.say(""); save(); }, "A new story and three new graphs")); return r; })());
    p.side.append(seg, buildBox, matchBox, p.note);

    /* ---- drawing ---- */
    /** The grid, T seconds by D meters (the small match graphs zoom in on their trips so the shapes read from across the room). */
    function axes(sv, small, T, D) {
        clear(sv);
        T = T || M.SG_MAXT; D = D || M.SG_MAXD;
        const X = (t) => GX + (t / T) * GLW, Y = (d) => GY - (d / D) * GLH, g = s("g", { class: "sg-grid" }, sv), every = small ? (Math.max(T, D) <= 6 ? 1 : 2) : 2, f = small ? 26 : 0;
        for (let i = 1; i <= Math.max(T, D); i++) {
            if (i <= T) s("line", { x1: X(i), x2: X(i), y1: GY, y2: GY - GLH, class: "gl" }, g);
            if (i <= D) s("line", { x1: GX, x2: GX + GLW, y1: Y(i), y2: Y(i), class: "gl" }, g);
            if (i % every) continue;
            if (i <= T) txt(g, X(i), GY + 15 + f, String(i), "tk", { "text-anchor": "middle" });
            if (i <= D) txt(g, GX - 6 - f / 4, Y(i) + 4 + f / 3, String(i), "tk", { "text-anchor": "end" });
        }
        s("path", { d: "M" + GX + " " + (GY - GLH - 6) + " V" + GY + " H" + (GX + GLW + 6), class: "ax" }, g);
        txt(g, GX - 6 - f / 4, GY + 15 + f, "0", "tk", { "text-anchor": "end" });
        if (!small) {
            txt(g, GX + GLW, GY + 34, "Time (seconds)", "axl", { "text-anchor": "end" });
            txt(g, GX - 30, GY - GLH - 12, "Distance from home (m)", "axl");
        }
        return { X, Y };
    }
    /** The trip's graph, up to time upto (all of it if upto is null). */
    function drawTrip(sv, d0, ps, o) {
        const { X, Y } = axes(sv, o.small, o.T, o.D), P = M.sgPoints(d0, ps), g = s("g", { class: "sg-pts" }, sv);
        if (o.hide) { txt(g, GX + GLW / 2, GY - GLH / 2, o.small ? "?" : "Sketch it first, then Play", "sg-hid", { "text-anchor": "middle" }); return; }
        const end = o.upto == null ? Infinity : o.upto;
        ps.forEach(([dt, v], i) => {
            const [t0, a] = P[i]; if (t0 >= end) return;
            const t1 = Math.min(P[i + 1][0], end), b = a + v * (t1 - t0), kd = kindOf(v);
            const seg2 = s("g", { class: "sg-seg " + kd + (o.sel === i ? " sel" : "") }, g);
            s("line", { x1: X(t0), y1: Y(a), x2: X(t1), y2: Y(b), class: "sg-ln" }, seg2);
            if (o.tap) {
                const hit = s("line", { x1: X(t0), y1: Y(a), x2: X(t1), y2: Y(b), class: "sg-hit", tabindex: "0", role: "button", "aria-label": "Piece " + M.sgLetter(i) + ": " + M.sgWords(v, dt) }, seg2);
                const go2 = (e) => { e.stopPropagation(); sel = i; p.sync(); };
                hit.addEventListener("click", go2); hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go2(e); } });
            }
            if (!o.small && t1 === P[i + 1][0]) txt(seg2, (X(t0) + X(t1)) / 2, (Y(a) + Y(b)) / 2 - 8, M.sgLetter(i), "sg-lt", { "text-anchor": "middle" });
        });
        P.forEach(([t, d]) => { if (t <= end) s("circle", { cx: X(t), cy: Y(d), r: o.small ? 4 : 3.6, class: "sg-j" }, g); });
        if (o.upto != null && o.upto < M.sgTime(ps)) s("circle", { cx: X(o.upto), cy: Y(M.sgAt(d0, ps, o.upto)), r: 6, class: "sg-now" }, g);
    }
    function drawPath(d, dir) {
        clear(path);
        const X = (v) => P0 + (v / M.SG_MAXD) * (P1 - P0), g = s("g", { class: "sg-pg" }, path);
        s("path", { d: "M12 " + (PY - 2) + " l14 -14 l14 14 v16 h-28 z M22 " + (PY + 14) + " v-8 h8 v8", class: "sg-house" }, g);
        txt(g, 26, PY + 26, "home", "sg-hm", { "text-anchor": "middle" });
        s("line", { x1: X(0), x2: X(M.SG_MAXD), y1: PY + 14, y2: PY + 14, class: "sg-road" }, g);
        for (let i = 0; i <= M.SG_MAXD; i++) { s("line", { x1: X(i), x2: X(i), y1: PY + 10, y2: PY + 18, class: "sg-tk" }, g); if (i % 2 === 0) txt(g, X(i), PY + 30, i + (i === M.SG_MAXD ? " m" : ""), "tk", { "text-anchor": "middle" }); }
        const w = s("g", { class: "sg-walker" + (dir ? " go" : ""), transform: "translate(" + X(d) + " " + (PY - 6) + ")" }, path);
        s("circle", { cx: 0, cy: -24, r: 5.5 }, w); s("path", { d: "M0 -18 V2 M0 2 L-7 16 M0 2 L7 16 M-8 -10 L0 -13 L8 -10", class: "sg-body" }, w);
        if (dir) s("path", { d: dir > 0 ? "M12 -10 h12 m-5 -5 l5 5 l-5 5" : "M-12 -10 h-12 m5 -5 l-5 5 l5 5", class: "sg-arrow" }, w);
        path.setAttribute("aria-label", "Walker " + d + " meters from home");
    }

    /* ---- Play: walk the trip on this screen, drawing the graph as it goes ---- */
    const SPEED = 0.55;   // seconds on screen for each second of the trip
    function go() {
        const S = st(); stop();
        const T = M.sgTime(S.ps), t0 = performance.now(), key = JSON.stringify([S.d0, S.ps]);
        play = { raf: 0, key };
        bPlay.innerHTML = ICON.stop + "<span>Stop</span>"; bPlay.setAttribute("aria-pressed", "true");
        const step = (now) => {
            if (!play) return;
            const t = Math.min(T, (now - t0) / 1000 / SPEED), S2 = st(), d = M.sgAt(S2.d0, S2.ps, t);
            const piece = M.sgPoints(S2.d0, S2.ps).findIndex(([tt], i) => i < S2.ps.length && t >= tt && t < tt + S2.ps[i][0]);
            drawPath(Math.round(d * 100) / 100, piece >= 0 ? Math.sign(S2.ps[piece][1]) : 0);
            drawTrip(graph, S2.d0, S2.ps, { upto: t, sel: -1 });
            sBody.querySelectorAll(".sg-w").forEach((e, i) => e.classList.toggle("now", i === piece));
            if (t >= T) { played = key; stop(); p.sync(); return; }
            play.raf = requestAnimationFrame(step);
        };
        play.raf = requestAnimationFrame(step);
    }
    function stop(redraw) {
        if (play) cancelAnimationFrame(play.raf);
        play = null; bPlay.innerHTML = ICON.play + "<span>Play</span>"; bPlay.setAttribute("aria-pressed", "false");
        if (redraw) p.sync();
    }

    p.sync = () => {
        const S = st(), match = S.m === "match";
        bBuild.setAttribute("aria-pressed", String(!match)); bMatch.setAttribute("aria-pressed", String(match));
        buildBox.hidden = match; matchBox.hidden = !match; path.style.display = match ? "none" : ""; graph.style.display = match ? "none" : ""; minis.hidden = !match;
        if (match) {
            if (play) stop();
            const q = S.mq; if (!q) { M.sgNewMatch(S); return save(); }
            const shown = S.pk >= 0, right = S.pk === q.a;
            sq.textContent = "Which graph matches the story?"; story.dataset.tone = shown ? (right ? "green" : "amber") : "";
            sBody.textContent = M.sgStory(q.d0, q.ps);
            const zoom = { T: 4, D: 4 };   // one scale for all three, so steepness compares fairly
            q.opts.forEach((o) => { zoom.T = Math.max(zoom.T, M.sgTime(o)); M.sgPoints(q.d0, o).forEach(([, d]) => { zoom.D = Math.max(zoom.D, Math.ceil(d) + 1); }); });
            zoom.T = Math.min(M.SG_MAXT, zoom.T); zoom.D = Math.min(M.SG_MAXD, zoom.D);
            q.opts.forEach((o, i) => {
                drawTrip(miniSv[i].sv, q.d0, o, { small: true, T: zoom.T, D: zoom.D });
                const b = miniSv[i].b; b.classList.toggle("pk", S.pk === i); b.classList.toggle("ok", shown && right && i === q.a); b.classList.toggle("no", shown && S.pk === i && !right);
                b.setAttribute("aria-pressed", String(S.pk === i));
            });
            verdict.textContent = !shown ? "Read each part of the story and find it on a graph: away goes up, still is flat, back goes down. Then tap the graph that fits."
                : right ? "Yes, graph " + "ABC"[q.a] + ". " + M.sgLinear(q.ps).why
                    : "Not graph " + "ABC"[S.pk] + ". " + whyWrong(q, S.pk);
            verdict.dataset.tone = shown ? (right ? "green" : "amber") : "";
            return;
        }
        story.dataset.tone = "";
        if (sel >= S.ps.length) sel = S.ps.length - 1;
        sq.textContent = "The story";
        clear(sBody);
        const start = S.d0 ? "Sam starts " + S.d0 + (S.d0 === 1 ? " meter" : " meters") + " from home, " : "Sam starts at home, ";
        sBody.append(start);
        S.ps.forEach(([dt, v], i) => {
            if (i) sBody.append(i === S.ps.length - 1 ? ", and then " : ", then ");
            const w = h("span", "sg-w " + kindOf(v) + (i === sel ? " sel" : "")); w.append(h("b", null, M.sgLetter(i)), M.sgWords(v, dt));
            sBody.appendChild(w);
        });
        sBody.append(".");
        const key = JSON.stringify([S.d0, S.ps]), hide = S.hg && played !== key;
        if (!play) { drawPath(S.d0, 0); drawTrip(graph, S.d0, S.ps, { sel, tap: true, hide }); }
        graph.setAttribute("aria-label", hide ? "The graph is hidden: sketch it, then press Play" : "Distance-time graph. " + M.sgStory(S.d0, S.ps));
        clear(pieces);
        S.ps.forEach(([dt, v], i) => {
            const b = btn('<b>' + M.sgLetter(i) + '</b>' + ICON[kindOf(v)] + "<span>" + dt + " s</span>", "mt-chip sg-pc " + kindOf(v), () => { sel = i; p.sync(); }, "Piece " + M.sgLetter(i) + ": " + M.sgWords(v, dt));
            b.setAttribute("aria-pressed", String(i === sel)); pieces.appendChild(b);
        });
        const [dt, v] = S.ps[sel];
        edH.textContent = "Piece " + M.sgLetter(sel);
        bAway.setAttribute("aria-pressed", String(v > 0)); bStill.setAttribute("aria-pressed", String(v === 0)); bBack.setAttribute("aria-pressed", String(v < 0));
        spRow.hidden = !v; bSlow.setAttribute("aria-pressed", String(Math.abs(v) === 1)); bFast.setAttribute("aria-pressed", String(Math.abs(v) === 2));
        sT.refresh(); sStart.refresh(); bDel.disabled = S.ps.length <= 1;
        bAdd.disabled = S.ps.length >= M.SG_MAXP || M.sgTime(S.ps) >= M.SG_MAXT;
        const sh = M.sgShape(S.d0, S.ps, sel), mixed = new Set(S.ps.map((x) => Math.abs(x[1])).filter(Boolean)).size > 1;   // "steeper" only when there's a slower piece to compare
        fact.dataset.kind = kindOf(v);
        factH.textContent = hide ? "Piece " + M.sgLetter(sel) + ": up, flat or down?" : "Piece " + M.sgLetter(sel) + ": " + sh.kind + (sh.steep && mixed ? ", " + sh.steep : "");
        factW.textContent = hide ? "Sketch the graph, then press Play to check." : sh.why;
        lin.textContent = hide ? "" : M.sgLinear(S.ps).why; lin.hidden = hide;
        tHide.setAttribute("aria-pressed", String(!!S.hg));
        void dt;
    };
    /** Why a picked graph doesn't fit: the first piece that's different. */
    function whyWrong(q, i) {
        const o = q.opts[i], j = o.findIndex((x, n) => x[0] !== q.ps[n][0] || x[1] !== q.ps[n][1]);
        if (j < 0) return "Look again.";
        const want = q.ps[j], got = o[j], part = ["first", "second", "third", "fourth", "fifth", "sixth"][j];
        if (Math.sign(want[1]) !== Math.sign(got[1])) return "In the " + part + " part, Sam " + M.sgWords(want[1], want[0]).replace(/ for .*/, "") + ", so that part should " + (want[1] > 0 ? "go up" : want[1] < 0 ? "go down" : "be flat") + ".";
        if (want[1] !== got[1]) return "In the " + part + " part, Sam walks " + (Math.abs(want[1]) === 2 ? "quickly, so it should be steeper." : "slowly, so it should be less steep.");
        return "In the " + part + " part, Sam " + M.sgWords(want[1], want[0]) + ", so that part should cover " + want[0] + (want[0] === 1 ? " second" : " seconds") + " on the time axis.";
    }
    return p;
}
