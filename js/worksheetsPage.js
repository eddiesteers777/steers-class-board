/* ==========================================
   Anchor Board — Worksheets page (worksheets.html, Dec 1). Pick a class and a style; the sheet and its key build at once from
   the standards Question Bank (js/worksheetStyles.js). The standards start from what the class is teaching now (Standards page
   marks: Teaching, else the newest Taught this nine weeks, else the next in the Timeline); the class, standards and "I can"
   fill the header. Print the sheet or the key, or download either as Word (js/wordDoc.js).
   "What fits" shows how many bank problems on the chosen standards suit each style, so it is clear what new bank
   questions help (Eddie: "I plan to build up the question bank more"). ?demo works on this device only.
   Fresh numbers (Phase 3, Dec 4): when a chosen standard has fresh-number templates, a Problems picker shows Bank (the
   default) / Fresh numbers / Both. With fresh numbers a printed set can be Versions A-D (same problem types in the same
   order, new numbers, a key each) or one sheet per student in a period (first names only). Each sheet's footer carries
   a reprint code; the set's settings are saved under that code (sheets/s_CODE, no student names) so Reprint rebuilds
   the exact sheets and keys (js/freshSheets.js).
========================================== */
import { STYLES, buildStyle, fitCount, styleFit, styleNeed, stylePics } from "./worksheetStyles.js?v=8";
import { makeCode, cleanCode, freshBuild, freshCodes, freshSet, nameCopies, versionCopies } from "./freshSheets.js?v=4";
import qrcode from "./vendor/qrcode.js?v=1";
import { loadStdBank, inClass } from "./stdBank.js?v=7";
import { loadPictures } from "./stdPictures.js?v=2";
import { STANDARDS } from "../data/standards.js?v=60";
import { icanOf } from "./stdContent.js?v=2";
import { MY_CLASSES } from "./myStandards.js?v=2";
import { lanesFor, timelineNext, unitOf } from "./timelineCore.js?v=3";
import { SCHOOL_YEAR } from "./schoolCal.js?v=59";

const demo = new URLSearchParams(location.search).has("demo");
const store = await import(demo ? "./localStore.js?v=58" : "./boardStore.js?v=60");
const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };
const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const iso = (d) => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);

const CLASSES = MY_CLASSES.filter((c) => STANDARDS[c.std || c.id]).map((c) => [c.id, c.label, c.std || c.id]);
const LEVEL_OPTS = [["sub", "Sub day: on-ramp + on level"], ["mixed", "Mixed"], ["stretch", "With stretch"]];
let cls = CLASSES.some((c) => c[0] === keep("ws-cls")) ? keep("ws-cls") : (CLASSES.find((c) => c[0] === "8th") || CLASSES[0] || [""])[0];
let style = STYLES.some((s) => s.id === keep("ws-style")) ? keep("ws-style") : "maze";
let levels = "sub", view = "sheet", seedBump = 0, codes = [], picked = false, BANK = [], PICS = [], progress = {}, timeline = {}, last = null, uid = "";
let src = "bank", copies = "1", per = "", setCode = "", setSig = "", copyIx = 0, set = null, rosters = {}, PER = [];   // fresh numbers: Bank stays the default on every load
let lifeline = keep("ws-life") === "1", qrOn = keep("ws-qr") !== "0";   // add-ons, remembered on this device
const PH = "Topic, for the title (optional)";
const stdKey = () => (CLASSES.find((c) => c[0] === cls) || [])[2] || cls;
const label = () => (CLASSES.find((c) => c[0] === cls) || [])[1] || cls;

/* ---------- which standards to start from ---------- */
function startCodes() {
    const p = progress[stdKey()] || {}, since = (SCHOOL_YEAR.nineWeeks.filter((q) => q.start <= iso(new Date())).pop() || {}).start || "";
    const teaching = Object.entries(p).filter(([, m]) => m && m.s === "teaching").map(([c]) => c);
    if (teaching.length) return teaching.slice(0, 4);
    const taught = Object.entries(p).filter(([, m]) => m && m.s === "taught" && String(m.d || "") >= since).sort((a, b) => String(b[1].d).localeCompare(String(a[1].d))).map(([c]) => c);
    if (taught.length) return taught.slice(0, 2);
    try { const n = timelineNext(stdKey(), lanesFor(stdKey(), timeline[stdKey()]), progress); return ((n && n.next) || []).slice(0, 2).map((x) => x.code); } catch (e) { return []; }
}
const itemsFor = (st) => (st === "gallery" ? PICS : BANK).filter((x) => inClass(x, stdKey()) && codes.includes(x.std));   // Graph Gallery reads the bank's picture questions
/** Spiral Tide's earlier standards: marked Taught (or Reteach) and not this week's, in Timeline order; with no marks,
    the standards before this week's in the Timeline. Up to 8, newest first. */
function spiralOf() {
    const k = stdKey(), p = progress[k] || {}, order = lanesFor(k, timeline[k]).flat();
    let list = Object.entries(p).filter(([c, m]) => m && /^(taught|reteach)$/.test(m.s || "") && !codes.includes(c)).map(([c]) => c);
    if (!list.length) { const first = Math.min(...codes.map((c) => order.indexOf(c)).filter((i) => i >= 0)); list = Number.isFinite(first) ? order.slice(0, first) : []; }
    list = list.sort((a, b) => order.indexOf(b) - order.indexOf(a)).slice(0, 8);
    return { codes: list, items: BANK.filter((x) => inClass(x, k) && list.includes(x.std)) };
}

/* ---------- the controls ---------- */
function seg(id, items, cur, pick) {
    const host = $(id); host.textContent = "";
    items.forEach(([v, t]) => { const b = el("button", null, t); b.type = "button"; b.setAttribute("aria-pressed", v === cur ? "true" : "false"); b.onclick = () => pick(v); host.appendChild(b); });
}
function drawControls() {
    seg("classes", CLASSES.map((c) => [c[0], c[1]]), cls, (v) => { cls = v; keep("ws-cls", v); picked = false; codes = startCodes(); seedBump = 0; $("topic").value = ""; drawAll(); });
    seg("levels", LEVEL_OPTS, levels, (v) => { levels = v; drawAll(); });
    const fc = [...new Set(freshCodes(codes).concat(freshCodes(codes, true)))], canFresh = fc.length > 0;
    $("srcRow").hidden = !canFresh;
    if (!canFresh) src = "bank";
    seg("src", [["bank", "Bank"], ["fresh", "Fresh numbers"], ["both", "Both"]], src, (v) => { src = v; copyIx = 0; if (v !== "fresh") copies = "1"; drawAll(); });
    const left = codes.filter((c) => !fc.includes(c));
    $("srcNote").textContent = !canFresh ? "" : src === "bank" ? "Fresh numbers are ready for " + fc.join(", ") + "." : left.length && src === "fresh" ? "No fresh numbers yet for " + left.join(", ") + ", so " + (left.length === 1 ? "it is" : "they are") + " left out." : "";
    $("copyRow").hidden = src !== "fresh";
    seg("copies", [["1", "One sheet"], ["2", "Versions A-B"], ["3", "A-C"], ["4", "A-D"], ["per", "One per student"]], copies, (v) => { copies = v; copyIx = 0; drawAll(); });
    const pers = PER.filter((p) => p[1] === cls).map((p) => p[0]);
    if (!pers.includes(per)) per = pers[0] || "";
    const ps = $("per"); ps.hidden = copies !== "per"; ps.textContent = "";
    pers.forEach((p) => { const o = el("option", null, p + " period (" + ((rosters[p] || []).length) + ")"); o.value = p; o.selected = p === per; ps.appendChild(o); });
    if (!pers.length) ps.appendChild(el("option", null, "No period for this class"));
    seg("view", [["sheet", "Student sheet"], ["key", "Key"]], view, (v) => { view = v; drawControls(); drawPreview(); });
    const cc = $("codes"); cc.textContent = "";
    if (!codes.length) cc.appendChild(el("span", "ws-none", "Pick standards"));
    codes.forEach((c) => { const s = (STANDARDS[stdKey()].standards || []).find((x) => x.code === c); const chip = el("span", "ws-chip"); chip.appendChild(el("b", null, c)); if (s) chip.title = s.text; cc.appendChild(chip); });
    if (codes.length) {   // the title names the unit, two units, or "Mixed Review"
        const names = [...new Set(codes.map((c) => (unitOf(stdKey(), c) || {}).name).filter(Boolean))];
        $("topic").placeholder = names.length === 1 ? names[0] : names.length === 2 ? names.join(" and ") : names.length ? "Mixed Review" : PH;
    }
    const st = $("styles"); st.textContent = ""; const shown = [];
    STYLES.forEach((s) => {
        let items = itemsFor(s.id);
        if (src !== "bank") {   // what fits with fresh numbers: one copy's fresh problems for this style (hidden when the style can't use them)
            const f = styleFit(s.id);
            if (!f || (src === "fresh" && s.spiral)) { if (src === "fresh") return; }
            else {
                const fo = { codes, levels, code: "ACD-100", copies: versionCopies(1), fit: f, need: styleNeed(s.id), cross: s.id === "maze", pics: stylePics(s.id) };
                const fresh = freshSet(fo).pools[0]; items = src === "fresh" ? fresh : items.concat(fresh);
                if (src === "fresh" && freshBuild(Object.assign(fo, { make: (list, seed) => buildStyle(s.id, list, { seed, levels, codes, clsLabel: label() }) }), 4).error) return;   // a trial sheet: hide a style these standards can't fill
            }
        }
        const b = el("button", "ws-style" + (s.id === style ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", s.id === style ? "true" : "false");
        b.appendChild(el("span", "ws-ico ws-ico-" + s.id, "")); b.appendChild(el("b", null, s.name)); b.appendChild(el("span", "ws-blurb", s.blurb));
        let n = fitCount(s.id, items);
        if (s.id === "gallery" && !n.ok) { const all = PICS.filter((x) => inClass(x, stdKey())), by = [...new Set(all.map((x) => x.std))]; if (by.length) n = { ok: false, text: n.n + " fit here · picture questions are on " + by.slice(0, 6).join(", ") + (by.length > 6 ? "…" : "") }; }
        if (s.spiral) { const sp = spiralOf(); n = { ok: sp.codes.length >= 3, text: sp.codes.length ? sp.codes.length + " earlier standards: " + sp.codes.slice(0, 4).join(", ") + (sp.codes.length > 4 ? "…" : "") : "needs standards marked Taught earlier" }; }
        b.appendChild(el("span", "ws-fit" + (n.ok ? "" : " low"), n.text));
        b.onclick = () => { style = s.id; keep("ws-style", s.id); seedBump = 0; drawAll(); };
        st.appendChild(b); shown.push(s.id);
    });
    if (!shown.includes(style) && shown.length) { style = shown.includes("bank") ? "bank" : shown[0]; [...st.children].forEach((b, i) => { const on = shown[i] === style; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); }); }   // fresh numbers hid this style
}
function drawStdList() {
    const box = $("stdlist"); box.textContent = "";
    const counts = {}; BANK.filter((x) => inClass(x, stdKey())).forEach((x) => { counts[x.std] = (counts[x.std] || 0) + 1; });
    (STANDARDS[stdKey()].standards || []).forEach((s) => {
        const lab = el("label", "ws-std"), cb = el("input"); cb.type = "checkbox"; cb.checked = codes.includes(s.code);
        cb.onchange = () => { picked = true; codes = cb.checked ? codes.concat([s.code]) : codes.filter((c) => c !== s.code); seedBump = 0; drawControls(); build(); };
        lab.append(cb, el("b", null, s.code), el("span", null, s.text), el("small", null, (counts[s.code] || 0) + " in bank"));
        box.appendChild(lab);
    });
}
$("pick").onclick = () => { const b = $("stdlist"), open = b.hidden; b.hidden = !open; $("pick").setAttribute("aria-expanded", open ? "true" : "false"); $("pick").textContent = open ? "Done" : "Change"; if (open) drawStdList(); };
$("topic").oninput = () => { clearTimeout($("topic")._t); $("topic")._t = setTimeout(build, 300); };
$("again").onclick = () => { if (src !== "bank") setCode = ""; else seedBump++; build(); };   // fresh numbers: a new code, new numbers

/* ---------- build and show ---------- */
const topicText = () => $("topic").value.trim() || ($("topic").placeholder !== PH ? $("topic").placeholder : "");
function seedOf() { let h = 2166136261; for (const ch of cls + "|" + style + "|" + codes.join(",") + "|" + levels) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) + seedBump * 7919; }
function build() {
    const msg = $("msg"); msg.textContent = ""; msg.classList.remove("bad");
    set = null;
    if (!codes.length) { last = null; drawPreview(); msg.textContent = "Pick at least one standard."; return; }
    const topic = topicText();
    const qrUrl = qrOn && uid ? new URL("class.html?t=" + encodeURIComponent(uid) + "&c=" + encodeURIComponent(cls), location.href).href : "";
    const o = { seed: seedOf(), levels, clsLabel: label(), codes, ican: codes.map(icanOf).filter(Boolean), topic, lifeline, qrUrl, qrcode, spiral: style === "spiral" ? spiralOf() : null };
    if (src !== "bank") return buildFresh(o, msg);
    last = buildStyle(style, itemsFor(style), o);
    if (last.error) { msg.textContent = last.error; msg.classList.add("bad"); last = null; }
    else msg.textContent = last.count + " problems from your question bank" + (last.picture ? " · the picture is a secret on the student sheet (" + last.picture + " on the key)" : "") + ".";
    drawPreview();
}
/* ---------- fresh numbers: a printed set (versions or one per student), each copy with the reprint code in its footer ---------- */
const sigOf = () => [cls, style, codes.join(","), levels, src, copies, copies === "per" ? per : ""].join("|");
function copyList() {
    if (src !== "fresh" || copies === "1") return versionCopies(1);
    if (copies === "per") return nameCopies(rosters[per] || []);
    return versionCopies(+copies);
}
function stamp(sh, c, key) {
    const t = [key ? "Key" : "", c.show, "Code " + setCode].filter(Boolean).join(" · ");
    sh.appendChild(el("p", "ws-foot", t));
    if (copies === "per" && src === "fresh") {
        if (key) { const h = sh.querySelector(".sh-title"); if (h) h.textContent = "Key for " + c.show + ": " + h.textContent; }
        else { const r = sh.querySelector(".sh-name .rule"); if (r) { const w = el("span", "ws-who", c.show); r.replaceWith(w); } }
    }
}
function buildFresh(o, msg) {
    if (!setCode || setSig !== sigOf()) { setCode = makeCode(); setSig = sigOf(); }   // new settings, new code
    const list = copyList();
    if (!list.length) { last = null; drawPreview(); msg.textContent = per ? "No students on the " + per + " period roster yet. Add them on the Rosters page." : "This class has no period yet."; msg.classList.add("bad"); return; }
    const f = styleFit(style);
    const got = f ? freshBuild({ codes, levels, code: setCode, copies: list, fit: f, need: styleNeed(style), cross: style === "maze", pics: stylePics(style), extra: src === "both" ? itemsFor(style) : [], make: (items, seed) => buildStyle(style, items, Object.assign({}, o, { seed })) })
        : { builds: [buildStyle(style, itemsFor(style), o)] };   // Both on a bank-only style (Graph Gallery, Spiral Tide): the bank's problems
    if (!f && got.builds[0].error) got.error = got.builds[0].error;
    if (got.error) { last = null; drawPreview(); msg.textContent = got.error; msg.classList.add("bad"); return; }
    const out = got.builds.map((b, c) => { stamp(b.sheet, list[c], false); stamp(b.key, list[c], true); return Object.assign(b, { copy: list[c] }); });
    set = out; if (copyIx >= out.length) copyIx = 0; last = out[copyIx];
    const nf = last.used.filter((x) => x.fresh).length;
    msg.textContent = (src === "both" ? (last.count - nf) + " from your question bank and " + nf + " with fresh numbers" : last.count + " problems with fresh numbers") +
        (out.length > 1 ? " · " + out.length + (copies === "per" ? " students, a sheet and a key each" : " versions, same problem types in the same order") : "") + " · reprint code " + setCode + ".";
    drawPreview();
}
async function saveSet() {   // the settings behind the code (no student names), so Reprint can rebuild it
    if (!set || !setCode) return;
    const doc = { code: setCode, cls, style, codes, levels, src, copies, per: copies === "per" ? per : "", topic: $("topic").value.trim(), lifeline, qr: qrOn, made: iso(new Date()) };
    try { await store.save("sheets/s_" + setCode.replace("-", ""), doc); } catch (e) { status("The reprint code could not be saved (" + e.message + ")", "bad"); }
}
function readOnce(path) { return new Promise((res) => { let off = null, done = false; off = store.watch(path, (s) => { if (s.pending || done) return; done = true; res(s.exists ? s.data : null); setTimeout(() => off && off(), 0); }, () => { if (!done) { done = true; res(null); } }); }); }
$("reprintGo").onclick = async () => {
    const code = cleanCode($("reprint").value), msg = $("msg");
    if (!code) { msg.textContent = "A reprint code looks like 4K7-219 (three letters or numbers, then three numbers)."; msg.classList.add("bad"); return; }
    const d = await readOnce("sheets/s_" + code.replace("-", ""));
    if (!d) { msg.textContent = "No printed set with code " + code + " on this account."; msg.classList.add("bad"); return; }
    if (!CLASSES.some((c) => c[0] === d.cls)) { msg.textContent = "Code " + code + " is for a class that is not on this page."; msg.classList.add("bad"); return; }
    cls = d.cls; style = d.style; codes = d.codes || []; levels = d.levels || "sub"; src = d.src || "fresh"; copies = d.copies || "1"; per = d.per || ""; picked = true; copyIx = 0;
    $("topic").value = d.topic || ""; lifeline = !!d.lifeline; qrOn = d.qr !== false; $("lifeline").checked = lifeline; $("qron").checked = qrOn;
    setCode = code; setSig = sigOf();
    drawAll();
    if (set) $("msg").textContent = "Rebuilt from code " + code + " (printed " + (d.made || "earlier") + "). " + $("msg").textContent;
};
$("reprint").onkeydown = (e) => { if (e.key === "Enter") $("reprintGo").click(); };
$("per").onchange = () => { per = $("per").value; copyIx = 0; drawAll(); };
$("copyPick").onchange = () => { copyIx = +$("copyPick").value || 0; if (set) { last = set[copyIx]; drawPreview(); } };

function drawPreview() {
    const box = $("preview"); box.textContent = "";
    ["printSheet", "printKey", "wordSheet", "wordKey", "again"].forEach((id) => { $(id).disabled = !last; });
    $("openVault").hidden = !(last && last.code) || !!(set && set.length > 1);   // a vault opens for one code, not a set of versions
    const cp = $("copyPick"); cp.hidden = !(set && set.length > 1); cp.textContent = "";
    if (set && set.length > 1) set.forEach((b, i) => { const o = el("option", null, "Show: " + b.copy.show); o.value = String(i); o.selected = i === copyIx; cp.appendChild(o); });
    $("printSheet").textContent = set && set.length > 1 ? "Print all " + set.length + " sheets" : "Print sheet";
    $("printKey").textContent = set && set.length > 1 ? "Print all " + set.length + " keys" : "Print key";
    if (!last) return;
    const s = el("div", "ws-paper"); s.appendChild(view === "key" ? last.key : last.sheet); box.appendChild(s);
}
function drawAll() { drawControls(); if (!$("stdlist").hidden) drawStdList(); build(); }

const styleName = () => (STYLES.find((s) => s.id === style) || {}).name || "Worksheet";
const fileBase = (key) => { const t = topicText(), c = set && set.length > 1 ? " - " + (copies === "per" ? per + " period" : set.length + " versions") : set ? "" : ""; return (key ? "TEACHER KEY - " : "") + styleName() + (t ? " - " + t : "") + " (" + label() + ")" + c + (set ? " - code " + setCode : ""); };
/** Dec 4: a printed copy gets its own arrowhead ids. With the screen's ids the browser used the hidden on-screen marker, so
    picture arrowheads (axis ends, number-line rays) vanished on paper. */
function ownIds(n, k) {
    n.querySelectorAll("marker[id]").forEach((m) => {
        const was = "url(#" + m.id + ")", now = m.id + "-p" + k; m.id = now;
        n.querySelectorAll("[marker-start],[marker-end]").forEach((e) => ["marker-start", "marker-end"].forEach((a) => { if (e.getAttribute(a) === was) e.setAttribute(a, "url(#" + now + ")"); }));
    });
    return n;
}
function printIt(key) {
    if (!last) return;
    const p = $("wsPrint"); p.textContent = "";
    (set || [last]).forEach((b, k) => p.appendChild(ownIds((key ? b.key : b.sheet).cloneNode(true), k)));   // a set prints every copy, one per page
    if (set) saveSet();
    const was = document.title; document.title = fileBase(key); document.body.dataset.print = "ws";
    const done = () => { window.removeEventListener("afterprint", done); document.title = was; delete document.body.dataset.print; p.textContent = ""; };
    window.addEventListener("afterprint", done); window.print(); setTimeout(done, 1500);
}
async function wordIt(key, btn) {
    if (!last) return;
    const was = btn.textContent; btn.disabled = true; btn.textContent = "Making the Word file…";
    try {
        if ((view === "key") !== key) { view = key ? "key" : "sheet"; drawControls(); drawPreview(); }
        if (set) saveSet();
        const W = await import("./wordDoc.js?v=5"), sh = $("preview").querySelector(".sheet");   // a set: the copy on screen
        W.saveFile(await W.sheetToDocx(sh, { title: fileBase(key) }), W.fileName(fileBase(key)));
        status("Word file saved to your Downloads", "ok");
    } catch (e) { status("The Word file could not be made (" + e.message + ")", "bad"); }
    finally { btn.disabled = false; btn.textContent = was; }
}
/* Vault Code: open the vault on the board. The link carries only a check of the code (js/vaultCode.js). */
async function vaultHash(code) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("anchor-vault|" + code)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 20); }
$("openVault").onclick = async () => {
    if (!last || !last.code) return;
    const url = new URL("vaultcode.html#h=" + (await vaultHash(last.code)) + "&n=" + last.code.length + "&t=" + encodeURIComponent("Vault Code" + (topicText() ? ": " + topicText() : "")), location.href).href;
    window.open(url, "_blank", "noopener");
};
$("lifeline").checked = lifeline; $("qron").checked = qrOn;
$("lifeline").onchange = () => { lifeline = $("lifeline").checked; keep("ws-life", lifeline ? "1" : "0"); build(); };
$("qron").onchange = () => { qrOn = $("qron").checked; keep("ws-qr", qrOn ? "1" : "0"); build(); };
$("printSheet").onclick = () => printIt(false); $("printKey").onclick = () => printIt(true);
$("wordSheet").onclick = (e) => wordIt(false, e.currentTarget); $("wordKey").onclick = (e) => wordIt(true, e.currentTarget);

/* ---------- start ---------- */
const user = await store.ready();
if (!user) location.replace("login.html");
else {
    $("who").textContent = demo ? "This device only, nothing is saved" : "Signed in as " + user.name;
    uid = user.uid || "";
    [BANK, PICS] = await Promise.all([loadStdBank(), loadPictures().catch(() => [])]);
    PER = demo ? [["1st", "8th"], ["2nd", "8th"], ["5th", "7th"], ["6th", "8th-acc"]] : (await import("../data/weeks.js?v=64")).PERIODS;
    if (demo) { const n = ["Ava R.", "Ben S.", "Ava T.", "Cy D.", "Dee M.", "Eli P."]; await store.save("rosters/all", { periods: { "1st": n, "2nd": n.slice(0, 4), "5th": n.slice(1), "6th": n.slice(0, 5) } }); }
    let got = 0; const go = () => { if (++got === 2) { if (!picked) codes = startCodes(); status(demo ? "This device only" : "Ready", "ok"); drawAll(); } };
    store.watch("rosters/all", (s) => { if (s.pending) return; rosters = (s.exists && s.data && s.data.periods) || {}; if (got >= 2 && copies === "per") drawAll(); }, () => {});
    store.watch("standards/progress", (s) => { if (s.pending) return; progress = (s.exists && s.data) || {}; if (got < 2) go(); }, () => go());
    store.watch("standards/timeline", (s) => { if (s.pending) return; timeline = (s.exists && s.data) || {}; if (got < 2) go(); }, () => go());
}
