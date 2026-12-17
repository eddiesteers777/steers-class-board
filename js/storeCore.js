/* ==========================================
   Anchor Board — the Student hub Store's list and drawings (Dec 17; Eddie, phase 3: "tokens + looks-only store").
   Looks only: a title under their name, an aura behind their character and a pet beside it. Nothing here helps a score.
   ITEMS ids, kinds and prices are the same as functions-hub/core.js STORE (tools/hub/hub.test.mjs checks they match);
   the server decides what a student owns and can afford, this file only names and draws things.
   Generic for any teacher: no school, class or teacher names.
========================================== */

/** How tokens come in (the same numbers as functions-hub/core.js TOKENS). */
export const TOKENS = { welcome: 10, boss: 10, pb: 2, pbDay: 3, good: 5, up: 5, giveMax: 25 };
/** The teacher's reasons (the same list as functions-hub/core.js GIVE_WHY). */
export const GIVE_WHY = ["Great effort", "Helping others", "Hard work", "Teamwork", "Great question", "Bounced back", "Bonus"];
export const KINDS = [["ti", "Titles", "Shows under your name"], ["au", "Auras", "Glows behind your character"], ["pe", "Pets", "Floats beside your character"]];
/** [id, kind, price, name, a few words]. */
export const ITEMS = [
    ["ti-star", "ti", 10, "Rising Star", "Just getting started"],
    ["ti-ninja", "ti", 15, "Number Ninja", "Quick with numbers"],
    ["ti-fix", "ti", 15, "Fraction Fixer", "Parts of a whole, sorted"],
    ["ti-ace", "ti", 20, "Equation Ace", "Solves for x"],
    ["ti-solve", "ti", 20, "Problem Solver", "Finds a way"],
    ["ti-back", "ti", 25, "Comeback Kid", "Never stays down"],
    ["ti-boss", "ti", 30, "Boss Breaker", "Helped take down a boss"],
    ["ti-brain", "ti", 30, "Big Brain", "Thinks it through"],
    ["ti-legend", "ti", 50, "Math Legend", "The top title"],
    ["au-glow", "au", 25, "Blue Glow", "A soft blue light"],
    ["au-leaf", "au", 30, "Green Swirl", "A slow green spin"],
    ["au-fire", "au", 40, "Fire", "Flames that flicker"],
    ["au-storm", "au", 40, "Storm", "Purple with lightning"],
    ["au-stars", "au", 45, "Starfield", "Twinkling stars"],
    ["au-rain", "au", 55, "Rainbow", "Every color, turning"],
    ["au-gold", "au", 70, "Golden", "Shining gold rays"],
    ["pe-bot", "pe", 40, "Bolt", "A little robot"],
    ["pe-owl", "pe", 45, "Hoot", "A wise owl"],
    ["pe-slime", "pe", 45, "Blob", "A bouncy slime"],
    ["pe-cat", "pe", 50, "Whiskers", "A friendly cat"],
    ["pe-ghost", "pe", 55, "Boo", "A shy ghost"],
    ["pe-dragon", "pe", 75, "Ember", "A baby dragon"],
];
const BY = new Map(ITEMS.map((x) => [x[0], x]));
export const item = (id) => BY.get(id) || null;
export const titleOf = (on) => { const it = on && item(on.ti); return it ? it[3] : ""; };

/** What one line of their token history says. h: [when, n, kind, label]. */
export function earnWords(h) {
    const [, n, kind, label] = h;
    const what = kind === "welcome" ? "Welcome to the Store" : kind === "boss" ? "Your class beat the boss" : kind === "pb" ? (+label > 1 ? label + " new personal bests" : "New personal best")
        : kind === "good" ? "B or above" + (label ? " on " + label : "") : kind === "up" ? "Beat your last score" + (label ? " on " + label : "") : kind === "give" ? (label || "From your teacher") : "Tokens";
    return { n, what, from: kind === "give" ? "From your teacher" : "" };
}

/* ---------- drawings ---------- */
const O = 'stroke="#1B2240" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
const EYES = (x1, x2, y, r = 3.4) => '<circle cx="' + x1 + '" cy="' + y + '" r="' + r + '" fill="#1B2240"/><circle cx="' + x2 + '" cy="' + y + '" r="' + r + '" fill="#1B2240"/>'
    + '<circle cx="' + (x1 + 1.2) + '" cy="' + (y - 1.3) + '" r="1.1" fill="#fff"/><circle cx="' + (x2 + 1.2) + '" cy="' + (y - 1.3) + '" r="1.1" fill="#fff"/>';
const PETS = {
    "pe-bot": '<path d="M30 8v7" ' + O + ' fill="none"/><circle cx="30" cy="7" r="3.4" fill="#6FE3FF" ' + O + ' class="pt-blink"/>'
        + '<rect x="14" y="15" width="32" height="24" rx="8" fill="#B9C7DD" ' + O + '/><rect x="18" y="19" width="24" height="14" rx="5" fill="#16264A"/>'
        + '<rect x="21" y="23" width="6" height="5" rx="2" fill="#6FE3FF"/><rect x="33" y="23" width="6" height="5" rx="2" fill="#6FE3FF"/>'
        + '<rect x="19" y="40" width="22" height="13" rx="5" fill="#8EA2C2" ' + O + '/><circle cx="30" cy="46.5" r="2.6" fill="#F2B33D"/>'
        + '<path d="M19 44h-5M41 44h5" ' + O + ' fill="none"/>',
    "pe-owl": '<path d="M16 14l5 7M44 14l-5 7" ' + O + ' fill="none"/><ellipse cx="30" cy="33" rx="16" ry="19" fill="#9A6A3E" ' + O + '/>'
        + '<ellipse cx="30" cy="39" rx="9.5" ry="11" fill="#E8C997"/><circle cx="23" cy="25" r="7" fill="#fff" ' + O + '/><circle cx="37" cy="25" r="7" fill="#fff" ' + O + '/>'
        + EYES(23, 37, 25, 3.2) + '<path d="M28 31l2 3.5 2-3.5z" fill="#F2B33D" ' + O + '/>'
        + '<path d="M14.5 33c-3 5-2 11 2 14M45.5 33c3 5 2 11-2 14" ' + O + ' fill="none"/><path d="M25 52v3M35 52v3" ' + O + ' fill="none"/>',
    "pe-slime": '<path d="M10 48c0-14 8-28 20-28s20 14 20 28c0 4-4 5-8 5H18c-4 0-8-1-8-5z" fill="#5EDB8A" ' + O + '/>'
        + '<path d="M18 30c2-4 5-6 8-7" stroke="#C9FFD9" stroke-width="3" stroke-linecap="round" fill="none"/>'
        + EYES(24, 36, 37) + '<path d="M26.5 43c2 2 5 2 7 0" ' + O + ' fill="none"/><circle cx="20" cy="42" r="2.2" fill="#FF8FB0" opacity=".7"/><circle cx="40" cy="42" r="2.2" fill="#FF8FB0" opacity=".7"/>',
    "pe-cat": '<path d="M15 26l2-14 9 8M45 26l-2-14-9 8" fill="#F29A4A" ' + O + '/><path d="M18.5 15.5l1 5M41.5 15.5l-1 5" stroke="#FFC9A3" stroke-width="2.4" stroke-linecap="round"/>'
        + '<ellipse cx="30" cy="31" rx="16" ry="13" fill="#F29A4A" ' + O + '/>'
        + EYES(24, 36, 30, 3) + '<path d="M28.5 34.5h3l-1.5 2z" fill="#E0607E"/><path d="M27 38c1.5 1.4 4.5 1.4 6 0" ' + O + ' fill="none"/>'
        + '<path d="M13 32h7M13 36l7-1.5M47 32h-7M47 36l-7-1.5" stroke="#1B2240" stroke-width="1.4" stroke-linecap="round"/>'
        + '<path d="M20 43c-1 6 0 10 3 11h14c3-1 4-5 3-11" fill="#F29A4A" ' + O + '/><path d="M40 50c6 0 8-5 6-9" ' + O + ' fill="none"/>',
    "pe-ghost": '<path d="M13 52V28c0-10 7-18 17-18s17 8 17 18v24l-5.5-4-5.5 4-6-4-6 4-5.5-4z" fill="#F4F7FF" ' + O + '/>'
        + EYES(24, 36, 28, 3.6) + '<ellipse cx="30" cy="37" rx="3" ry="3.6" fill="#1B2240"/><circle cx="19" cy="34" r="2.6" fill="#FF9DBB" opacity=".75"/><circle cx="41" cy="34" r="2.6" fill="#FF9DBB" opacity=".75"/>',
    "pe-dragon": '<path d="M12 30c-6-4-7-12-4-16 5 1 9 6 10 11M48 30c6-4 7-12 4-16-5 1-9 6-10 11" fill="#8B6CF0" ' + O + ' class="pt-wing"/>'
        + '<path d="M22 13l2 7M38 13l-2 7" ' + O + ' fill="#F2D27A"/><path d="M21 12l4 8h-6zM39 12l-4 8h6z" fill="#F2D27A" ' + O + '/>'
        + '<ellipse cx="30" cy="30" rx="14" ry="12" fill="#4CC38A" ' + O + '/><ellipse cx="30" cy="35" rx="8" ry="5.5" fill="#BDF3D3" ' + O + '/>'
        + '<circle cx="27" cy="34.5" r="1" fill="#1B2240"/><circle cx="33" cy="34.5" r="1" fill="#1B2240"/>' + EYES(24, 36, 26, 3)
        + '<path d="M21 41c-1 6 0 10 3 12h12c3-2 4-6 3-12" fill="#4CC38A" ' + O + '/><path d="M26 45h8M26.5 49h7" stroke="#BDF3D3" stroke-width="2" stroke-linecap="round"/>'
        + '<path d="M38 50c6 1 10-2 10-7l3 1" ' + O + ' fill="none"/>',
};
/** A pet, as SVG markup (60 x 60). */
export function petSvg(id, size = 60) {
    const p = PETS[id]; if (!p) return "";
    return '<svg class="st-petsvg" viewBox="0 0 60 60" width="' + size + '" height="' + size + '" aria-hidden="true">' + p + "</svg>";
}
/** The aura's CSS class (css/hub.css .st-aura.au-...). */
export const auraClass = (id) => (item(id) && id.indexOf("au-") === 0 ? id : "");
/** A token, as SVG markup: a gold coin with a star (an icon, not an emoji). */
export const tokenSvg = (size = 18) => '<svg class="st-tok" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">'
    + '<circle cx="12" cy="12" r="10" fill="#F2B33D" stroke="#9A6A10" stroke-width="1.6"/><circle cx="12" cy="12" r="7" fill="none" stroke="#FFE19A" stroke-width="1.2"/>'
    + '<path d="M12 7.2l1.45 2.95 3.25.47-2.35 2.3.55 3.23L12 14.62l-2.9 1.53.55-3.23-2.35-2.3 3.25-.47z" fill="#FFF4D2"/></svg>';
