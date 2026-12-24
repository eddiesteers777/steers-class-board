/* ==========================================
   Anchor Board — Cloudstead's Build Battle on a student's Chromebook: the card with the math rules (loaded with js/steadPlay.js).
   Dec 23 2026. js/steadPlay.js does the building; js/steadBattle.js makes the rules and reads the island; js/steadCore.js counts points.

   The card looks the same however close a build is. It counts blocks only for rules where counting isn't the math, never says what
   the counts come to, and a rule is checked only when they press its Check button. Something not built yet costs no try. Once a rule
   is met it stays on watch: if building on breaks it, the card says so, because it has to be true when time is up.
========================================== */
import * as BT from "./steadBattle.js?v=6";
import * as R from "./steadCore.js?v=10";
import { ID, BLOCKS } from "./steadBlocks.js?v=2";

const WAIT_S = 8;
/** The colors this game's rules own, in the order of the rules. */
export const colorsOf = (s) => BT.share(s.ks, s.l0).flatMap((c) => c.split(",")).filter(Boolean).map((c) => ID[c]);

/** host: the island in js/steadPlay.js: a (its blocks), pic(block, size), burst, paint, dirty. */
export function ruling({ U, G, S, icon, host }) {
    const { el, btn } = U, box = el("section", "wkglass sdplan sdwar"), head = el("div", "sdplh"), title = el("b", null, "Math rules"), score = el("span", "sdwn"), body = el("div", "sdwr"); let folded = false, waitT = 0, rows = [], shownFor = "";
    box.setAttribute("aria-label", "The math rules"); const hold = [], note = [], last = () => G.extra.rl || (G.extra.rl = {});
    const fold = btn("sdplq", null, () => { setFold(!folded); U.sfx("tap"); }); fold.append(icon("up")); head.append(title, score); { const s = U.RA && U.RA.speakBtn(() => ({ q: S().ks.map((_, i) => (S().ok[i] ? "" : "Rule " + (i + 1) + ". " + R.nowRule(S(), i).say)).join(" "), choices: null })); if (s) head.append(s); } head.append(fold); box.append(head, body);
    function setFold(on) { folded = on; box.classList.toggle("folded", on); fold.setAttribute("aria-expanded", String(!on)); fold.setAttribute("aria-label", on ? "Show the math rules" : "Hide the math rules"); fold.title = (on ? "Show" : "Hide") + " the rules (E)"; }
    const whole = (x) => String(x).replace(/(?:f\(x\)|x³|\d*y²)(?: [+−] \d+)? = [^ ,.]+(?: [+−] [^ ,.]+)?/g, (m) => m.replace(/ /g, "\u00A0")),   // an equation never breaks across two lines
        text = (cls, x) => U.mathEl("p", cls, whole(x)), swatch = (t) => { const s = el("span", "sdwc"); t.co.forEach((c) => { const p = host.pic(ID[c], 40); if (p) { p.setAttribute("role", "img"); p.setAttribute("aria-label", BLOCKS[ID[c]].n); s.append(p); } }); return s; };

    /* ---------- one rule ---------- */
    function row(i) {
        const s = S(), h = hold[i], t = h ? h.t : R.nowRule(s, i), met = !!s.ok[i], c = el("div", "sdrule" + (met ? " met" : "")), dot = el("i", "sdwd", met ? "✓" : String(i + 1)), main = el("div", "sdwm"), top = el("div", "sdwt"), cnt = el("p", "sdplc"), fb = el("div", "sdplf"); top.append(el("b", null, BT.KINDS[t.k].n), swatch(t)); main.append(top); c.append(dot, main); fb.setAttribute("role", "status");
        const o = { c, cnt, fb, t, met, i, was: "" }; if (met) { main.append(cnt); return o; }
        main.append(text("sdplt", t.say)); { const x = U.RA && U.RA.esLine && U.RA.esLine(t.say, (q) => U.mathEl("p", null, q)); if (x) main.append(x); }
        const n = note[i], act = el("div", "sdwb"); if (h) { fb.className = "sdplf miss"; fb.append(el("b", null, "Here's how"), text(null, t.how)); } else if (n) { fb.className = "sdplf " + n.cls; if (n.head) fb.append(el("b", null, n.head)); fb.append(text(null, n.x)); if (n.cls === "miss") fb.append(el("p", "sdplw", "One more try with these numbers.")); } main.append(fb);
        o.go = btn("pbtn go sdwgo", "Check", () => (hold[i] ? fresh(i) : check(i))); o.go.setAttribute("aria-label", "Check rule " + (i + 1) + ", " + BT.KINDS[t.k].n); if (t.tally && !h) act.append(cnt); act.append(o.go); main.append(act); return o;
    }
    const key = () => JSON.stringify([S().sn, S().ok, S().tr, hold.map((h) => !!h), note.map((n) => n && n.x)]);
    function draw() { const y = box.scrollTop; shownFor = key(); rows = S().ks.map((_, i) => row(i)); body.replaceChildren(...rows.map((r) => r.c)); buttons(); counted(true); box.scrollTop = y; }
    function buttons() { clearTimeout(waitT); let more = false; rows.forEach((r) => { const h = hold[r.i]; if (!r.go) return; const n = h ? Math.ceil((h.until - Date.now()) / 1000) : 0; r.go.disabled = n > 0; r.go.textContent = !h ? "Check" : n > 0 ? "New numbers in " + n : "Get new numbers"; if (n > 0) more = true; }); if (more) waitT = setTimeout(buttons, 250); }
    /** The block counts, and whether the rules they met are still true. Only when the island has changed: reading it takes a moment. */
    let sawAt = -1, now = 0; function counted(force) {
        if (!host.a || (!force && sawAt === host.dirty)) return; sawAt = host.dirty;
        now = 0; rows.forEach((r) => { let x = "", bad = false; if (r.met) { const v = BT.see(r.t, host.a), j = v.r ? BT.judge(r.t, v.r) : null; bad = !(j && j.ok); if (!bad) now++; x = bad ? "Not true any more. " + (j ? j.say : v.wait) : BT.inWords(r.t, v.r).replace(/^./, (q) => q.toUpperCase()); } else if (r.t.tally) x = BT.tallyOf(r.t, host.a).map(([c, n]) => c[0].toUpperCase() + c.slice(1) + " " + n).join(", "); if (r.was !== x) { r.was = x; r.cnt.replaceChildren(...text("", x).childNodes); } r.c.classList.toggle("lost", bad); if (r.met) r.c.querySelector(".sdwd").textContent = bad ? "!" : "✓"; });
        const n = now + " of " + S().ks.length; if (score.textContent !== n) { score.textContent = n; score.setAttribute("aria-label", n + " rules true right now"); }   // what is true now, not what was true once: a rule they broke has to be fixed before time is up
    }

    /** What a check said, brought into view when the card is longer than the screen. */
    function seen(i) { const c = rows[i] && rows[i].c; if (!c) return; const b = box.getBoundingClientRect(), q = c.getBoundingClientRect(), low = q.bottom - b.bottom + 14, up = q.top - b.top - 10; if (low > 0) box.scrollTop += low; else if (up < 0) box.scrollTop += up; }

    /* ---------- Check ---------- */
    function check(i) {
        if (hold[i] || S().ok[i] || G.over || G.paused()) return; const t = R.nowRule(S(), i), v = BT.see(t, host.a), soft = (x) => { note[i] = { x, cls: "soft" }; draw(); seen(i); U.sfx("tap"); }; if (v.wait) { soft(v.wait); return; }
        const was = last(); if (was[i] === v.r) { soft("That's the same as your last check. Change something first."); return; } const r = G.happen(["b", i, v.r]); if (!r) return;
        if (r.ok) { note[i] = null; delete was[i]; U.sfx(S().st >= 3 ? "streak" : "right"); host.met(i, r, t); } else if (r.shown) { note[i] = null; delete was[i]; hold[i] = { t, until: Date.now() + WAIT_S * 1000 }; if (G.saveSoon) G.saveSoon(); U.sfx("miss"); }   // missed twice: how to do it, then the same rule with new numbers
        else { was[i] = v.r; note[i] = { x: r.say, cls: "miss", head: "Not yet." }; U.sfx("miss"); } G.keep(); draw(); seen(i); host.paint();
    }
    function fresh(i) { if (!hold[i] || Date.now() < hold[i].until) return; hold[i] = null; note[i] = { x: "New numbers. Two fresh tries.", cls: "soft" }; draw(); seen(i); U.sfx("tap"); }
    /** How tall the tower they point at is, for the rules about towers. */
    function tag(hit) { if (!hit || !host.a) return ""; const id = host.at(hit.x, hit.y, hit.z), i = S().ks.findIndex((k, j) => (k === "rise" || k === "grow") && ID[R.nowRule(S(), j).co[0]] === id); if (i < 0) return ""; let n = 1, y = hit.y; while (host.at(hit.x, y - 1, hit.z) === id) { y--; n++; } y = hit.y; while (host.at(hit.x, y + 1, hit.z) === id) { y++; n++; } return n + " tall"; }
    setFold(false);
    return { el: box, draw, tag, check, setFold, get folded() { return folded; }, counted() { if (shownFor !== key()) draw(); else counted(false); }, reset() { hold.length = note.length = 0; draw(); }, now: () => now, still: () => S().ks.filter((_, i) => S().ok[i] && host.a && BT.met(R.nowRule(S(), i), host.a)).length, stop() { clearTimeout(waitT); } };
}
