/* ==========================================
   Anchor Board — Student hub, "Character" (Eddie, Dec 16 2026: "Can you make it where they can change their avatar on
   the student dashboard as well").

   The same dress-up pieces as the Vault Raid waiting room (js/play.js studio), as the first tab of "Make it yours"
   (js/hubStyle.js). Pieces they haven't earned show a lock and what earns them, never a price. Each tap shows on the
   character at the top of their page at once; Save sends it to the hub server ("look" op), which checks it again
   (functions-hub/core.js cleanLookFor) and keeps it with their game record, so Vault Raid starts in it too.
========================================== */
import * as Buddy from "./buddy.js?v=2";
import * as C3 from "./char3d.js?v=1";

/** The waiting room's tabs: [name, [part keys]]. */
export const PART_TABS = [["Hair", ["h", "c"]], ["Face", ["e", "m", "s"]], ["Top", ["t", "u"]], ["Bottoms", ["b", "v"]], ["Shoes", ["f", "w"]], ["Hat", ["a", "k"]], ["Glasses", ["g"]], ["Back", ["x"]]];
/** What the dressing room looks closer at on each tab (js/char3d.js room). */
export const PART_VIEW = ["head", "head", "body", "body", "feet", "head", "head", "body"];
export const BACK_YAW = 160;   // the Back tab turns the character round
const COLOR_PARTS = { s: Buddy.SKINS.map((c) => [c]), c: Buddy.HAIR_COLORS, u: Buddy.COLORS, v: Buddy.COLORS, w: Buddy.COLORS, k: Buddy.COLORS };
const FACE_PARTS = new Set(["h", "e", "m", "a", "g"]);

/** What they've earned toward pieces, from their slim game record (or none yet). Pure. */
export function earnedOf(me) {
    const k = me && typeof me === "object" ? me : {};
    return { xp: Math.max(0, +k.xp || 0), lv: Object.values(k.t && typeof k.t === "object" ? k.t : {}).filter((t) => !!(t && t.m)).length, b: Array.isArray(k.b) ? k.b.slice() : [] };
}
/** The look their page shows: their saved one, or the one picked from their name until they dress it up. Pure. */
export const lookOf = (nm, lk) => (lk && Buddy.validLook(lk) ? lk : Buddy.seedLook(nm || ""));
export const isBack = (part) => (PART_TABS[part] || [])[0] === "Back";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const lockIcon = () => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "hl-lock"); s.innerHTML = '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'; return s; };

/**
 * Draw the Character tab into box. st: { lk, part (index in PART_TABS) }. ctx: { me (earnedOf), pick(lk), part(i) }.
 */
export function charTab(box, st, ctx) {
    const me = ctx.me || earnedOf(null), o = Buddy.parse(st.lk), tab = PART_TABS[st.part] ? st.part : 0, back = isBack(tab);
    box.append(el("p", "hs-hint hl-intro", "Your Vault Raid character. Tap a piece to try it on."));
    const chips = el("div", "hs-chips hl-parts"); chips.setAttribute("role", "tablist"); chips.setAttribute("aria-label", "Outfit");
    PART_TABS.forEach(([n], i) => { const b = btn("hs-chip hl-tab", n, () => ctx.part(i)); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(i === tab)); b.setAttribute("aria-pressed", String(i === tab)); chips.append(b); });
    box.append(chips);
    let locked = 0;
    PART_TABS[tab][1].forEach((key) => {
        const part = Buddy.PARTS.find((p) => p[0] === key), color = !!COLOR_PARTS[key];
        box.append(el("p", "hs-sub", part[1]));
        const row = el("div", color ? "hs-swatches hl-swatches" : "hl-tiles");
        row.setAttribute("role", "radiogroup"); row.setAttribute("aria-label", part[1]);
        part[2].forEach(([name, need], i) => {
            const ok = Buddy.earned(need, me), on = o[key] === i, next = Buddy.stringify(Object.assign({}, o, { [key]: i }));
            const how = ok ? "" : Buddy.needText(need);
            const b = btn((color ? "hs-sw hl-sw" : "hl-tile") + (on ? " on" : "") + (ok ? "" : " locked"), null, ok ? () => ctx.pick(next) : null);
            b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on));
            b.setAttribute("aria-label", ok ? name : name + ", unlocks with " + how); b.title = ok ? name : name + ": unlocks with " + how;
            if (color) {
                const d = el("span", "hs-dot"); d.style.background = COLOR_PARTS[key][i][0];
                if (!ok) d.append(lockIcon());
                b.append(d, el("span", "hs-swn", ok ? name : how));
            } else {
                const shown = key === "h" ? Buddy.stringify(Object.assign({}, o, { h: i, a: 0 })) : next;   // hair shows with the hat off
                const pic = el("span", "hl-pic"); C3.picture(pic, "look-" + key + i, 72, 76, { lk: shown, face: FACE_PARTS.has(key), yaw: back ? BACK_YAW : undefined }, () => Buddy.svg(shown, { size: FACE_PARTS.has(key) ? 62 : 74, face: FACE_PARTS.has(key), still: true, yaw: back ? BACK_YAW : undefined }));
                if (!ok) pic.append(lockIcon());
                b.append(pic, el("span", "hl-tn", name));
                if (!ok) b.append(el("small", "hl-need", how));
            }
            if (!ok) { b.disabled = true; locked++; }
            row.append(b);
        });
        box.append(row);
    });
    box.append(el("p", "hs-hint hl-foot", locked ? "Pieces with a lock unlock with XP, levels and badges from Vault Raid. Once you earn one, it's yours for good." : "Save keeps it here and in Vault Raid."));
}
