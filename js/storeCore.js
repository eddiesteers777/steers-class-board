/* ==========================================
   Anchor Board — the Student hub Store's list and drawings (Dec 17; Eddie, phase 3: "tokens + looks-only store").
   Looks only: a title under their name, an aura behind their character and a pet beside it. Nothing here helps a score.
   ITEMS ids, kinds and prices are the same as functions-hub/core.js STORE (tools/hub/hub.test.mjs checks they match);
   the server decides what a student owns and can afford, this file only names and draws things.
   Dec 17: six more pets (Eddie: "maybe you could add some more pets"), same drawn style and price range.
   Generic for any teacher: no school, class or teacher names.
========================================== */

/** How tokens come in (the same numbers as functions-hub/core.js TOKENS). */
export const TOKENS = { welcome: 10, boss: 10, pb: 2, pbDay: 3, good: 5, up: 5, giveMax: 25 };
/** The teacher's reasons (the same list as functions-hub/core.js GIVE_WHY). */
export const GIVE_WHY = ["Great effort", "Helping others", "Hard work", "Teamwork", "Great question", "Bounced back", "Bonus"];
export const KINDS = [["ti", "Titles", "Shows under your name"], ["au", "Auras", "Glows behind your character"], ["pe", "Pets", "Floats beside your character"],
    ["hd", "Head", "Floats above your head"], ["hn", "Hand", "Held beside you"]];
/** The Store's shelves: [tab, label, hint, kinds]. Extras (Dec 17, Eddie: "exclusive items, like a crown or a halo... or they
 *  can hold a balloon", and "pretty expensive... they also have to reach a certain level") are sold only here, cost more
 *  than any pet and need a level (locks cracked) too. The free clothes in Make it yours stay as they are. */
export const TABS = [["ti", "Titles", "Shows under your name", ["ti"]], ["au", "Auras", "Glows behind your character", ["au"]], ["pe", "Pets", "Floats beside your character", ["pe"]],
    ["ex", "Extras", "Only in the Store. Reach the level, then buy", ["hd", "hn"]]];
/** [id, kind, price, name, a few words, level needed (extras only)]. */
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
    ["pe-frog", "pe", 40, "Ribbit", "A hoppy frog"],
    ["pe-pup", "pe", 45, "Biscuit", "A happy puppy"],
    ["pe-bunny", "pe", 50, "Hops", "A fluffy bunny"],
    ["pe-penguin", "pe", 55, "Pip", "A penguin in a scarf"],
    ["pe-octo", "pe", 60, "Inky", "A wiggly octopus"],
    ["pe-fox", "pe", 65, "Rusty", "A clever fox"],
    ["ex-balloon", "hn", 90, "Balloon", "A shiny balloon to hold", 2],
    ["ex-trophy", "hn", 110, "Trophy", "A gold cup, held high", 3],
    ["ex-halo", "hd", 130, "Halo", "A glowing ring above you", 4],
    ["ex-crown", "hd", 160, "Royal Crown", "A floating crown with gems", 5],
];
const BY = new Map(ITEMS.map((x) => [x[0], x]));
export const item = (id) => BY.get(id) || null;
/** The level (locks cracked) an extra needs before it can be bought; 0 for everything else. */
export const levelOf = (id) => { const it = item(id); return (it && it[5]) || 0; };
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
    "pe-frog": '<ellipse cx="19" cy="52.5" rx="6" ry="2.6" fill="#7BD34F" ' + O + '/><ellipse cx="41" cy="52.5" rx="6" ry="2.6" fill="#7BD34F" ' + O + '/>'
        + '<path d="M10 45c0-11 9-19 20-19s20 8 20 19c0 5-5 8-10 8H20c-5 0-10-3-10-8z" fill="#7BD34F" ' + O + '/><ellipse cx="30" cy="47" rx="10" ry="4.6" fill="#D8F5B8"/>'
        + '<circle cx="21" cy="24" r="7.5" fill="#7BD34F" ' + O + '/><circle cx="39" cy="24" r="7.5" fill="#7BD34F" ' + O + '/>'
        + '<circle cx="21" cy="24" r="4.8" fill="#fff"/><circle cx="39" cy="24" r="4.8" fill="#fff"/>' + EYES(21, 39, 24, 2.7)
        + '<path d="M22 36c4 4 12 4 16 0" ' + O + ' fill="none"/><circle cx="16" cy="37" r="2.4" fill="#FF8FB0" opacity=".7"/><circle cx="44" cy="37" r="2.4" fill="#FF8FB0" opacity=".7"/>',
    "pe-pup": '<path d="M39 48c5 0 8-3 8-8" ' + O + ' fill="none" class="pt-wag"/>'
        + '<path d="M21 39c-1 6 0 11 3 14h12c3-3 4-8 3-14" fill="#E8B77A" ' + O + '/><path d="M22.5 42h15" stroke="#E0475B" stroke-width="3.2" stroke-linecap="round"/><circle cx="30" cy="45" r="2.1" fill="#F2B33D" ' + 'stroke="#1B2240" stroke-width="1.2"/>'
        + '<ellipse cx="30" cy="27" rx="15" ry="13.5" fill="#E8B77A" ' + O + '/><ellipse cx="36.5" cy="23" rx="5.5" ry="5" fill="#C98E52"/>'
        + '<path d="M16 16c-6 1-8 11-5 18 4 1 7-3 7-8M44 16c6 1 8 11 5 18-4 1-7-3-7-8" fill="#8A5A34" ' + O + '/>'
        + EYES(24, 36, 24, 3) + '<ellipse cx="30" cy="33" rx="7" ry="5" fill="#FFF1DC" ' + O + '/><ellipse cx="30" cy="31" rx="2.7" ry="2" fill="#1B2240"/>'
        + '<path d="M29 35.8h2.4v2.3c0 1.6-2.4 1.6-2.4 0z" fill="#FF7FA0"/><path d="M27.6 34.6c1 1 3.8 1 4.8 0" stroke="#1B2240" stroke-width="1.4" stroke-linecap="round" fill="none"/>',
    "pe-bunny": '<circle cx="42" cy="47" r="3.8" fill="#fff" ' + O + '/>'
        + '<path d="M22.5 22c-4-8-4-17 0-18 4 1 4.5 10 3 18M37.5 22c4-8 4-17 0-18-4 1-4.5 10-3 18" fill="#F1EEF8" ' + O + ' class="pt-ear"/>'
        + '<path d="M22.8 18c-1.4-4-1.4-9 0-11M37.2 18c1.4-4 1.4-9 0-11" stroke="#FFB3C7" stroke-width="2.4" stroke-linecap="round" fill="none"/>'
        + '<ellipse cx="30" cy="45" rx="12" ry="8.5" fill="#F1EEF8" ' + O + '/><ellipse cx="24" cy="53" rx="4.2" ry="2.4" fill="#F1EEF8" ' + O + '/><ellipse cx="36" cy="53" rx="4.2" ry="2.4" fill="#F1EEF8" ' + O + '/>'
        + '<ellipse cx="30" cy="30" rx="13" ry="11.5" fill="#F1EEF8" ' + O + '/>' + EYES(25, 35, 29, 2.9)
        + '<path d="M28.5 33.4h3l-1.5 1.7z" fill="#FF7FA0"/><path d="M30 35.1v1.2M27.5 36.8c1 .9 2 .6 2.5-.5.5 1.1 1.5 1.4 2.5.5" stroke="#1B2240" stroke-width="1.4" stroke-linecap="round" fill="none"/>'
        + '<circle cx="21" cy="34" r="2.3" fill="#FF9DBB" opacity=".75"/><circle cx="39" cy="34" r="2.3" fill="#FF9DBB" opacity=".75"/>',
    "pe-penguin": '<ellipse cx="25" cy="53" rx="4" ry="2.2" fill="#F2B33D" ' + O + '/><ellipse cx="35" cy="53" rx="4" ry="2.2" fill="#F2B33D" ' + O + '/>'
        + '<ellipse cx="30" cy="33" rx="15" ry="19" fill="#4A68A0" ' + O + '/><ellipse cx="30" cy="38" rx="10" ry="12.5" fill="#F4F7FF"/>'
        + '<circle cx="25" cy="25" r="6" fill="#F4F7FF"/><circle cx="35" cy="25" r="6" fill="#F4F7FF"/>' + EYES(25, 35, 25, 2.8)
        + '<path d="M27.4 29.2l2.6 3.2 2.6-3.2z" fill="#F2B33D" stroke="#1B2240" stroke-width="1.4" stroke-linejoin="round"/>'
        + '<circle cx="20.5" cy="30.5" r="2.2" fill="#FF9DBB" opacity=".75"/><circle cx="39.5" cy="30.5" r="2.2" fill="#FF9DBB" opacity=".75"/>'
        + '<path d="M15.5 30c-4 4-5 10-3 14 2-1 4-4 4-7M44.5 30c4 4 5 10 3 14-2-1-4-4-4-7" fill="#4A68A0" ' + O + ' class="pt-wing"/>'
        + '<path d="M19 37.5c4 2.2 18 2.2 22 0" stroke="#E0475B" stroke-width="3.6" stroke-linecap="round" fill="none"/><path d="M35.5 39.5l2.5 7" stroke="#E0475B" stroke-width="3.4" stroke-linecap="round"/>',
    "pe-octo": '<g class="pt-wiggle"><path d="M17 42c-3 5-2 10 2 11M24.5 45c-1 4 0 8 3 9M35.5 45c1 4 0 8-3 9M43 42c3 5 2 10-2 11" stroke="#1B2240" stroke-width="7.6" stroke-linecap="round" fill="none"/>'
        + '<path d="M17 42c-3 5-2 10 2 11M24.5 45c-1 4 0 8 3 9M35.5 45c1 4 0 8-3 9M43 42c3 5 2 10-2 11" stroke="#F27BB5" stroke-width="4.2" stroke-linecap="round" fill="none"/></g>'
        + '<path d="M12 35c0-14 8-23 18-23s18 9 18 23c0 6-8 9-18 9s-18-3-18-9z" fill="#F27BB5" ' + O + '/>'
        + '<circle cx="21" cy="21" r="2.4" fill="#FFB8DA"/><circle cx="40" cy="24" r="1.9" fill="#FFB8DA"/><circle cx="34" cy="16.5" r="1.5" fill="#FFB8DA"/>'
        + EYES(24, 36, 30, 3.2) + '<path d="M27 36c2 2 4 2 6 0" ' + O + ' fill="none"/><circle cx="19" cy="35" r="2.4" fill="#FF8FB0" opacity=".8"/><circle cx="41" cy="35" r="2.4" fill="#FF8FB0" opacity=".8"/>',
    "pe-fox": '<path d="M37 51c10 0 15-8 12-17-5 2-8 9-13 11" fill="#F07A2E" ' + O + ' class="pt-wag"/><path d="M49 34c-2.5 1-4 3-4.8 5.4 2.4 0 4.6-1.4 5.4-3.6z" fill="#FFF4E6"/>'
        + '<path d="M21 39c-1 6 0 11 3 14h12c3-3 4-8 3-14" fill="#F07A2E" ' + O + '/><path d="M26 42c0 4 2 8 4 8s4-4 4-8" fill="#FFF4E6"/>'
        + '<path d="M15 24l1-14 10 7M45 24l-1-14-10 7" fill="#F07A2E" ' + O + '/><path d="M18.4 14l.7 5.6M41.6 14l-.7 5.6" stroke="#3A2316" stroke-width="2.6" stroke-linecap="round"/>'
        + '<path d="M14 24c0-6 7-10 16-10s16 4 16 10c0 7-8 14-16 18-8-4-16-11-16-18z" fill="#F07A2E" ' + O + '/>'
        + '<path d="M16 27c4 1 9 4 14 12 5-8 10-11 14-12-2 6-8 11.5-14 14.6-6-3.1-12-8.6-14-14.6z" fill="#FFF4E6"/>'
        + EYES(23.5, 36.5, 25, 2.9) + '<ellipse cx="30" cy="38.6" rx="2.5" ry="1.9" fill="#1B2240"/>',
};
/** A pet, as SVG markup (60 x 60). */
export function petSvg(id, size = 60) {
    const p = PETS[id]; if (!p) return "";
    return '<svg class="st-petsvg" viewBox="0 0 60 60" width="' + size + '" height="' + size + '" aria-hidden="true">' + p + "</svg>";
}
const EXTRAS = {
    "ex-balloon": '<defs><radialGradient id="exBl" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FF9BB0"/><stop offset=".55" stop-color="#F0405E"/><stop offset="1" stop-color="#B81E3C"/></radialGradient></defs>'
        + '<path d="M20 34c-3 8 4 12 1 20s5 13 2 22 4 14 5 22" stroke="#E8ECF6" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
        + '<ellipse cx="20" cy="16" rx="14" ry="16" fill="url(#exBl)" ' + O + '/><path d="M17.5 31.5h5l-1 3h-3z" fill="#D8304E" ' + O + '/>'
        + '<ellipse cx="15" cy="10" rx="3.2" ry="5.2" fill="#fff" opacity=".55" transform="rotate(-20 15 10)"/>',
    "ex-trophy": '<path d="M18 13c-8 0-9 12 1 13M42 13c8 0 9 12-1 13" stroke="#B8860B" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
        + '<path d="M17 9h26v8c0 10-6 16-13 16s-13-6-13-16z" fill="#F5C542" ' + O + '/><path d="M22 12v6c0 5 2.6 9 6 10.6" stroke="#FFF1B0" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
        + '<path d="M27 33h6v7h-6z" fill="#D9A520" ' + O + '/><rect x="20" y="40" width="20" height="6" rx="1.6" fill="#F5C542" ' + O + '/><rect x="17" y="46" width="26" height="7" rx="2" fill="#6B4A2E" ' + O + '/>'
        + '<path d="M30 15.5l1.7 3.4 3.8.6-2.7 2.6.6 3.7-3.4-1.8-3.4 1.8.6-3.7-2.7-2.6 3.8-.6z" fill="#FFF8DC" class="pt-blink"/>',
    "ex-halo": '<ellipse cx="30" cy="30" rx="25" ry="9" fill="none" stroke="#FFF3B0" stroke-width="10" opacity=".35" class="pt-glow"/>'
        + '<ellipse cx="30" cy="30" rx="23" ry="7.5" fill="none" stroke="#B8860B" stroke-width="7.4"/><ellipse cx="30" cy="30" rx="23" ry="7.5" fill="none" stroke="#FFD95A" stroke-width="4.6"/>'
        + '<path d="M12 27.5c6-3.6 30-3.6 36 0" stroke="#FFF6C8" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
    "ex-crown": '<path d="M9 44l-3-27 13 11 11-18 11 18 13-11-3 27z" fill="#F5C542" ' + O + '/>'
        + '<path d="M9 44h42v7H9z" fill="#D9A520" ' + O + '/><path d="M14 23l2 15M30 16v20M46 23l-2 15" stroke="#FFF1B0" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>'
        + '<circle cx="6" cy="16" r="3.2" fill="#FFF1B0" ' + O + '/><circle cx="30" cy="9" r="3.6" fill="#FFF1B0" ' + O + '/><circle cx="54" cy="16" r="3.2" fill="#FFF1B0" ' + O + '/>'
        + '<path d="M30 37l4-5-4-5-4 5z" fill="#E0475B" stroke="#1B2240" stroke-width="1.4" stroke-linejoin="round"/><circle cx="17" cy="47.5" r="2.4" fill="#4FA3FF" stroke="#1B2240" stroke-width="1.2"/><circle cx="30" cy="47.5" r="2.4" fill="#4CC38A" stroke="#1B2240" stroke-width="1.2"/><circle cx="43" cy="47.5" r="2.4" fill="#4FA3FF" stroke="#1B2240" stroke-width="1.2"/>'
        + '<path d="M50 4l1.2 3 3 1.2-3 1.2L50 12.4l-1.2-3-3-1.2 3-1.2z" fill="#fff" class="pt-blink"/>',
};
/** An extra (crown, halo, balloon, trophy), as SVG markup (60 x 60; the balloon is 40 x 100, for its long string). */
export function extraSvg(id, size = 60) {
    const p = EXTRAS[id]; if (!p) return "";
    const vb = id === "ex-balloon" ? "0 0 40 100" : "0 0 60 60";
    return '<svg class="st-exsvg" viewBox="' + vb + '" width="' + (id === "ex-balloon" ? Math.round(size * 0.4) : size) + '" height="' + size + '" aria-hidden="true">' + p + "</svg>";
}
/** The aura's CSS class (css/hub.css .st-aura.au-...). */
export const auraClass = (id) => (item(id) && id.indexOf("au-") === 0 ? id : "");
/** A token, as SVG markup: a gold coin with a star (an icon, not an emoji). */
export const tokenSvg = (size = 18) => '<svg class="st-tok" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">'
    + '<circle cx="12" cy="12" r="10" fill="#F2B33D" stroke="#9A6A10" stroke-width="1.6"/><circle cx="12" cy="12" r="7" fill="none" stroke="#FFE19A" stroke-width="1.2"/>'
    + '<path d="M12 7.2l1.45 2.95 3.25.47-2.35 2.3.55 3.23L12 14.62l-2.9 1.53.55-3.23-2.35-2.3 3.25-.47z" fill="#FFF4D2"/></svg>';
