/* ==========================================
   Anchor Board — Freeze this screen (Eddie, Dec 2, 2026).

   "I often have an extra tab open to show on my projector screen that I want to stay on a specific slide",
   without it changing with the other screens, slowing down Anchor Board on his other devices, or fighting
   with Anchor Board open on the same computer.

   How: the Freeze button takes a picture of the page exactly as it looks (its HTML with every bit of code
   taken out, plus each drawing as an image), keeps it in this browser's own storage (js/freezeStore.js),
   and opens freeze.html to show it. freeze.html never loads Firebase, so a frozen screen:
     - makes no database reads and holds no connection (zero cost against the free daily limit)
     - can't take the "offline copy" lock that one Anchor Board tab holds (js/firebase.js, Nov 23)
     - doesn't hear the board's same-computer channel (BroadcastChannel), so nothing moves it
     - works with the wifi off.
   "Freeze this tab" turns the tab itself into the frozen screen, so its live connection closes too.
   "Frozen copy in a new tab" leaves this tab live and opens the picture next to it.

   Where: a glass pill top right in Board view (board.html), and a snowflake in Spotlight's top-right group
   (the Remote's Board view and the Board Builder). Mounted from the page, so js/boardApp.js and
   js/spotlight.js don't change.
========================================== */
import { saveShot, listShots, newId } from "./freezeStore.js?v=1";

const SNOW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M12 2v20M3.4 7l17.2 10M20.6 7L3.4 17M9.3 3.6 12 6.2l2.7-2.6M9.3 20.4 12 17.8l2.7 2.6M3.2 10.6l3.6-.9-1-3.6M20.8 13.4l-3.6.9 1 3.6M5.8 17.9l1-3.6-3.6-.9M18.2 6.1l-1 3.6 3.6.9"/></svg>';

/* Everything that is a control, not the lesson: hidden in the picture. */
const CHROME = ["#fsBtn", "#panelBtn", "#exit", ".bnav", "#connPill", "#sndTap", ".sndtap", "#ytPill", ".ytpill", "#ytPanel:not(.onboard):not(.onspot)",
    "#fzBtn", ".fzsheet", ".fzfrost", "#spotApp > .spg", "#spotApp > .sppage", "#spotApp > .sptoast", "#spotApp > .spfocus", "#liveStatus", ".swipetip",
    ".swipeflash", ".wbpages", "#tally", ".pshead .psbtns", ".callout", "dialog:not([open])"];

const blobToData = (b) => new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => resolve(""); r.readAsDataURL(b); });

/** Take the picture: the page's HTML without code, with every canvas's drawing kept as an image. */
export async function capture() {
    const de = document.documentElement;
    const oAll = [...de.querySelectorAll("*")];
    const clone = de.cloneNode(true);
    const cAll = [...clone.querySelectorAll("*")];
    oAll.forEach((o, i) => {
        const c = cAll[i]; if (!c) return;
        if (o.scrollTop || o.scrollLeft) c.setAttribute("data-fz-scroll", Math.round(o.scrollTop) + "," + Math.round(o.scrollLeft));
        const tag = o.tagName;
        if (tag === "CANVAS") {
            let url = null;
            try { if (o.width && o.height) url = o.toDataURL("image/png"); } catch (e) { /* a picture from another site: left blank */ }
            // The drawing goes in as the canvas's own background picture: pure CSS, so it shows in a frame that runs no code
            // (drawing into that frame's canvas from outside left it blank on screen in Chrome).
            if (url) c.setAttribute("style", (o.getAttribute("style") || "") + ";background:url(" + url + ") 0 0/100% 100% no-repeat");
        } else if (tag === "VIDEO") {
            try {
                const cv = document.createElement("canvas"); cv.width = o.videoWidth; cv.height = o.videoHeight;
                if (cv.width && cv.height) { cv.getContext("2d").drawImage(o, 0, 0); c.setAttribute("poster", cv.toDataURL("image/jpeg", 0.85)); }
            } catch (e) { /* no frame */ }
            c.removeAttribute("autoplay"); c.removeAttribute("src");
        } else if (tag === "INPUT") {
            if (o.type === "checkbox" || o.type === "radio") { if (o.checked) c.setAttribute("checked", ""); else c.removeAttribute("checked"); }
            else c.setAttribute("value", o.value);
        } else if (tag === "TEXTAREA") c.textContent = o.value;
        else if (tag === "SELECT") [...c.options].forEach((op, k) => { if (k === o.selectedIndex) op.setAttribute("selected", ""); else op.removeAttribute("selected"); });
        else if (tag === "IFRAME") {   // a video or another site can't be frozen: a quiet card in its place, if it was showing
            const r = o.getBoundingClientRect(), d = document.createElement("div");
            d.className = (o.className || "") + " fzoff"; if (o.id) d.id = o.id;
            d.setAttribute("style", (o.getAttribute("style") || "") + (r.width ? ";width:" + r.width + "px;height:" + r.height + "px" : ";display:none"));
            d.textContent = r.width > 120 ? "Live video isn’t shown on a frozen screen" : "";
            c.replaceWith(d);
        }
    });
    clone.querySelectorAll("*").forEach((n) => { for (const a of [...n.attributes]) if (/^on/i.test(a.name)) n.removeAttribute(a.name); });   // no code at all, not even onload
    clone.querySelectorAll("script,noscript,link[rel=modulepreload],link[rel=preconnect],link[rel=manifest],link[rel=preload]").forEach((n) => n.remove());
    const body = clone.querySelector("body");
    if (body) body.classList.remove("idle", "syncing");
    const head = clone.querySelector("head");
    if (head) {
        const base = document.createElement("base"); base.href = new URL(".", location.href).href; head.prepend(base);
        const st = document.createElement("style"); st.id = "fzCss";
        st.textContent = CHROME.join(",") + "{display:none!important}"
            + "html,body{overflow:hidden!important}*{cursor:none!important;caret-color:transparent!important}"
            + ".fzoff{display:flex;align-items:center;justify-content:center;text-align:center;background:rgba(8,27,69,.85);color:#DCE6FF;font:600 18px/1.3 'Instrument Sans',system-ui,sans-serif;border-radius:12px}";
        head.appendChild(st);
    }
    let html = "<!DOCTYPE html>\n" + clone.outerHTML;
    // pictures that live only in this tab's memory (blob: addresses) won't exist in another tab: copy them in
    const blobs = [...new Set(html.match(/blob:https?:\/\/[^"')\s&]+/g) || [])];
    for (const u of blobs) {
        let data = "";
        try { data = await blobToData(await (await fetch(u)).blob()); } catch (e) { /* gone already */ }
        html = html.split(u).join(data);
    }
    const bgOf = (n) => { const c = getComputedStyle(n).backgroundColor; return c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c) ? c : ""; };
    return { html, w: de.clientWidth || innerWidth, h: de.clientHeight || innerHeight, bg: bgOf(document.body) || bgOf(de) || "#081B45" };
}

/** A short name for the shelf: the screen's big title, and the class. */
function label() {
    const vis = (n) => n && n.getClientRects().length && getComputedStyle(n).visibility !== "hidden";
    const t = [...document.querySelectorAll("#screenHost h1, #screenHost h2, #stage h1, #stage h2, .slide h1, .slide h2")].find(vis);
    const tidy = (n) => ((n && n.textContent) || "").replace(/\s+/g, " ").trim();
    const sub = t && t.nextElementSibling && /^(P|SPAN|SMALL)$/.test(t.nextElementSibling.tagName) ? tidy(t.nextElementSibling) : "";   // "Wednesday · Problem 2 of 4"
    const name = ([tidy(t), sub].filter(Boolean).join(" \u00b7 ") || "Board").slice(0, 60);
    const ps = document.getElementById("periodSel"), per = ps && ps.selectedIndex >= 0 ? (ps.options[ps.selectedIndex].textContent || "").trim() : "";
    return { name, per };
}

async function freeze(where) {
    closeSheet();
    const id = newId(), lb = label();
    // A new tab must open inside the tap, or the browser blocks it. noopener: its own process, so a busy board tab never slows it.
    if (where === "new") window.open("freeze.html#" + id, "_blank", "noopener");
    let shot;
    try { shot = await capture(); }
    catch (e) { console.warn("Anchor Board: couldn't freeze this screen.", e); toast("Couldn’t freeze this screen. Try again."); return; }
    try { await saveShot(Object.assign(shot, { id, at: Date.now(), name: lb.name, per: lb.per, from: location.pathname.split("/").pop() || "board.html" })); }
    catch (e) { toast("This browser won’t save a frozen screen (private window?)."); return; }
    if (where === "new") { toast("Frozen copy opened in a new tab. This tab stays live."); return; }
    frost();
    setTimeout(() => location.assign("freeze.html#" + id), 380);
}

function toast(t) {
    let n = document.querySelector(".fztoast"); if (!n) { n = document.createElement("p"); n.className = "fztoast"; n.setAttribute("role", "status"); document.body.appendChild(n); }
    n.textContent = t; n.classList.remove("on"); void n.offsetWidth; n.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(() => n.classList.remove("on"), 3200);
}
function frost() { const f = document.createElement("div"); f.className = "fzfrost"; f.innerHTML = SNOW; document.body.appendChild(f); }

let sheet = null, sheetAnchor = null;
function closeSheet() { if (sheet) { sheet.remove(); sheet = null; } if (sheetAnchor) sheetAnchor.setAttribute("aria-expanded", "false"); sheetAnchor = null; document.removeEventListener("pointerdown", outside, true); document.removeEventListener("keydown", onKey, true); }
function outside(e) { if (sheet && !sheet.contains(e.target) && !(sheetAnchor && sheetAnchor.contains(e.target))) closeSheet(); }
function onKey(e) { if (e.key === "Escape") { e.stopPropagation(); closeSheet(); } }

/** The small glass card under the button. */
export function openSheet(anchor) {
    if (sheet) { closeSheet(); return; }
    ensureCss();
    sheet = document.createElement("div"); sheet.className = "fzsheet"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", "Freeze this screen");
    sheet.innerHTML = '<div class="fzhd"><span class="fzico">' + SNOW + '</span><div><b>Freeze this screen</b><small>Holds exactly what’s showing now</small></div></div>'
        + '<p class="fzwhy">A frozen screen uses no internet and no database. Nothing you do on other tabs or devices can change it.</p>'
        + '<button type="button" class="fzgo" data-w="here">' + SNOW + '<span><b>Freeze this tab</b><small>This tab stops following the lesson</small></span></button>'
        + '<button type="button" class="fzalt" data-w="new"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg><span><b>Frozen copy in a new tab</b><small>This tab stays live</small></span></button>'
        + '<a class="fzshelf" href="freeze.html" target="_blank" rel="noopener">Frozen screens on this computer<span></span></a>';
    sheet.querySelectorAll("button[data-w]").forEach((b) => { b.onclick = () => freeze(b.dataset.w); });
    sheet.querySelector(".fzshelf").onclick = () => closeSheet();
    document.body.appendChild(sheet);
    const r = anchor.getBoundingClientRect(), W = Math.min(340, innerWidth - 24);
    sheet.style.width = W + "px"; sheet.style.top = Math.round(r.bottom + 10) + "px";
    sheet.style.left = Math.round(Math.max(12, Math.min(innerWidth - W - 12, r.right - W))) + "px";
    sheetAnchor = anchor; anchor.setAttribute("aria-expanded", "true");
    listShots().then((l) => { const s = sheet && sheet.querySelector(".fzshelf span"); if (s && l.length) s.textContent = l.length; }).catch(() => {});
    setTimeout(() => { document.addEventListener("pointerdown", outside, true); document.addEventListener("keydown", onKey, true); const g = sheet && sheet.querySelector(".fzgo"); if (g) g.focus(); }, 0);
}

let cssDone = false;
function ensureCss() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement("style"); s.id = "fzUiCss";
    s.textContent = [
        // the pill in Board view: top right, glass like its neighbours, quiet while nobody touches the board
        "#fzBtn{display:none}",
        "body.board:not(.tvview):not(.spotmode) #fzBtn{display:inline-flex;align-items:center;gap:8px;position:fixed;top:14px;right:14px;z-index:6;height:44px;padding:0 16px;border-radius:999px;cursor:pointer;",
        "font:600 15px/1 var(--ui,'Instrument Sans',system-ui),sans-serif;color:#F4F8FF;opacity:.6;transition:opacity .3s;",
        "background:linear-gradient(180deg,rgba(255,255,255,.17),rgba(255,255,255,.06));background-color:rgba(12,28,66,.42);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);",
        "border:1px solid rgba(255,255,255,.26);box-shadow:inset 0 1px 0 rgba(255,255,255,.42),0 14px 40px rgba(2,8,26,.45),0 2px 8px rgba(2,8,26,.22)}",
        "body.board #fzBtn:hover,body.board #fzBtn:focus-visible,body.board #fzBtn[aria-expanded=true]{opacity:1}body.board.idle #fzBtn:not([aria-expanded=true]){opacity:.12}",
        "#fzBtn svg,.spfreeze svg{width:18px;height:18px}",
        // the card
        ".fzsheet{position:fixed;z-index:1000;box-sizing:border-box;padding:16px;border-radius:22px;color:#F4F8FF;font:500 14px/1.35 var(--ui,'Instrument Sans',system-ui),sans-serif;",
        "background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.05));background-color:rgba(10,24,60,.78);-webkit-backdrop-filter:blur(26px) saturate(170%);backdrop-filter:blur(26px) saturate(170%);",
        "border:1px solid rgba(255,255,255,.24);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 24px 60px rgba(2,8,26,.55);animation:fzIn .18s ease-out}",
        "@keyframes fzIn{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}",
        ".fzhd{display:flex;align-items:center;gap:12px}.fzhd b{display:block;font:700 18px/1.15 'Bricolage Grotesque',var(--ui,system-ui),sans-serif}.fzhd small{display:block;color:rgba(226,236,255,.72);font-size:13px;margin-top:2px}",
        ".fzico{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#E9F6FF,#9CCBFF 60%,#5B8FE0);color:#0B2A63;box-shadow:0 0 0 4px rgba(156,203,255,.18),0 0 18px rgba(156,203,255,.45)}.fzico svg{width:22px;height:22px}",
        ".fzwhy{margin:12px 2px 14px;color:rgba(226,236,255,.82);font-size:13.5px}",
        ".fzsheet button{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;text-align:left;padding:12px 14px;border-radius:16px;cursor:pointer;font:inherit;margin-top:8px}",
        ".fzsheet button svg{flex:none;width:22px;height:22px}.fzsheet button b{display:block;font-size:15.5px;font-weight:700}.fzsheet button small{display:block;font-size:12.5px;opacity:.78;margin-top:1px}",
        ".fzgo{border:0;color:#2A1C00;background:linear-gradient(180deg,#FFD271,#F2B33D);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 8px 20px rgba(242,179,61,.35)}.fzgo:hover{filter:brightness(1.05)}",
        ".fzalt{color:#F4F8FF;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2)}.fzalt:hover{background:rgba(255,255,255,.14)}",
        ".fzsheet button:focus-visible,.fzshelf:focus-visible{outline:3px solid #9CCBFF;outline-offset:2px}",
        ".fzshelf{display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding:8px 4px 0;border-top:1px solid rgba(255,255,255,.14);color:rgba(226,236,255,.85);font-size:13px;text-decoration:none}",
        ".fzshelf:hover{color:#fff}.fzshelf span{min-width:22px;text-align:center;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.12);font-weight:700}.fzshelf span:empty{display:none}",
        // the moment it freezes: a quick frost over the screen
        ".fzfrost{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;pointer-events:none;background:radial-gradient(ellipse at center,rgba(233,246,255,.0),rgba(186,222,255,.55));-webkit-backdrop-filter:blur(2px) saturate(.7);backdrop-filter:blur(2px) saturate(.7);animation:fzFrost .38s ease-out forwards}",
        ".fzfrost svg{width:120px;height:120px;color:#fff;filter:drop-shadow(0 0 24px rgba(156,203,255,.9));animation:fzSpin .38s ease-out}",
        "@keyframes fzFrost{from{opacity:0}to{opacity:1}}@keyframes fzSpin{from{transform:rotate(-40deg) scale(.6);opacity:0}to{transform:none;opacity:1}}",
        ".fztoast{position:fixed;left:50%;bottom:28px;z-index:1001;margin:0;transform:translate(-50%,12px);opacity:0;pointer-events:none;padding:12px 18px;border-radius:999px;color:#F4F8FF;font:600 15px/1.2 var(--ui,'Instrument Sans',system-ui),sans-serif;background:rgba(10,24,60,.85);border:1px solid rgba(255,255,255,.22);box-shadow:0 14px 40px rgba(2,8,26,.45);transition:opacity .25s,transform .25s}",
        ".fztoast.on{opacity:1;transform:translate(-50%,0)}",
        "@media (prefers-reduced-motion:reduce){.fzsheet,.fzfrost,.fzfrost svg{animation:none}}"
    ].join("");
    document.head.appendChild(s);
}

/** Board view (board.html): the glass pill, top right. */
export function mountBoardPill() {
    ensureCss();
    if (document.getElementById("fzBtn")) return;
    const b = document.createElement("button"); b.id = "fzBtn"; b.type = "button"; b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false");
    b.title = "Freeze what’s showing, with no internet or database"; b.innerHTML = SNOW + "<span>Freeze</span>";
    b.onclick = () => openSheet(b);
    document.body.appendChild(b);
}

/** Spotlight (the Remote's Board view and the Board Builder): a snowflake in the top-right glass group, before Full screen.
    Spotlight builds that group when it opens, so watch for it rather than change js/spotlight.js. */
export function mountSpotlight() {
    ensureCss();
    const add = () => {
        document.querySelectorAll("#spotApp .splive").forEach((g) => {
            if (g.querySelector(".spfreeze")) return;
            const b = document.createElement("button"); b.type = "button"; b.className = "spb spfreeze";
            b.title = "Freeze what’s showing, with no internet or database"; b.setAttribute("aria-label", "Freeze this screen"); b.setAttribute("aria-haspopup", "dialog");
            b.innerHTML = SNOW; b.onclick = () => openSheet(b);
            g.prepend(b);
        });
    };
    // Only Spotlight's own box is watched (its direct children), never the whole board, which redraws every quarter second.
    let watched = null;
    const hook = () => {
        const app = document.getElementById("spotApp");
        if (app && app !== watched) { watched = app; new MutationObserver(add).observe(app, { childList: true }); }
        add();
    };
    hook();
    new MutationObserver(hook).observe(document.body, { childList: true });
}
