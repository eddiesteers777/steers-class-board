/* ==========================================
   Anchor Board — the Arcade Hall's words for the places that aren't games (Dec 22 2026, QUEUE 328, Phase 2): the class game's gate, Play a classmate,
   My work, My path, My stats, the Store, Make it yours, and what is outside on the town's square (Dec 24, QUEUE 375): the Main Lobby's doors, the ferry to My Path and the zip line to the fair (QUEUE 387); and what is due next, which is where a student's pet leads. No page and no
   database: tools/hub/hall-words.test.mjs runs these in node. js/hallPage.js shows them.

   you: what js/hub.js hallYou() gives, or null for the teacher:
     { gw: null or left out | { gs: [its games, the one to lead to first], t (its topic), r (right so far), n (the goal), id (the first of gs that stands in the hall: js/hallPage.js puts it in) } game work their teacher gave that isn't finished,
       work: [{ id, t, ty, due (its due date, or how far along it is), dated (it is a date), late, go (the button's words), code (it needs the code from the board) }] still to do, soonest due first,
       path: null (their teacher isn't sending steps) | { hold (on hold), steps: [{ id, t, n, why, go, ready, done (turned in, and the next one isn't here yet) }] },
       stats: { lv, xp, coins, games, next: { t, pct } | null }, tokens: number | null (no Store yet), look, pet, hd, hn, au (what they wear on, hold and stand in from the Store), title,
       me (what they have earned: js/hubLook.js earnedOf), shut (true: their teacher closed the Wardrobe), noPark (true: and Harbor Park), walk: null (their teacher has My Path closed right now, so the ferry isn't running) | { cls, lamps: { a standard: how many of its lamps are lit } },
       fair (true: the zip line to Fairwinds, the fair's island, is running; false: their teacher has closed it; left out: this class has none, and nothing here says a word about it),
       sea (false: this class has no My Path at all, so there is no ferry), live (words when a class game is on, for the town's boards) }
   place(id, you, tg) -> { tag, d, facts: [[name, words]], go: [[button, what to open]] }. What to open: ["item", id], ["step", id], ["view", "work" | "path" |
     "stats"], ["store"], ["studio", a tab of Make it yours, or a number: one part of the character], ["join"], ["room", "make" | "join"], ["walk"] (My Path, js/pathPage.js) or ["walk", "flat"] (as a list), ["lobby", a bay of js/townMap.js]
     (the Main Lobby, in at that door), ["fair"] (the fair's island, js/fairPage.js).
========================================== */
const many = (n) => (+n || 0).toLocaleString("en-US"), some = (n, one, more) => many(n) + " " + (n === 1 ? one : more);

import { PARTS, earned, needText } from "./buddy.js?v=3";
/** The places, in the order the drawer lists them. */
export const PLACES = [["With your class", ["class", "duel"]], ["Your things", ["work", "path", "ferry", "stats"]], ["Wardrobe", ["me", "store", "style"]], ["Around town", ["town", "in", "lob-arcade", "paint", "zip"]]];
/** The Wardrobe is closed: their teacher switched it off for their class (Students > Codes). */
export const SHUT = "Your teacher closed the Wardrobe for now. It opens again when they say.", NOWALK = "The ferry isn't running today. Your teacher opens My Path when it's time.", NOPARK = "Your teacher closed Harbor Park for now. It opens again when they say.", NOFAIR = "Your teacher closed the fair for now. It opens again when they say.";
/** The fair opened while they were already in here: the zip line only stands in a town that is made after that. */
export const FAIRNOW = "The fair just opened. Press Ride in the Game list to go.";
const LOBBY = /^lob-/;

/** What this student could do next, first thing first: game work their teacher gave the class, then the assignment due soonest, or their path's next step when nothing is assigned. */
export const dues = (you) => { const g = you && you.gw && you.gw.id ? { id: you.gw.id, t: you.gw.t, when: you.gw.r + " of " + you.gw.n + " right", go: "Play", open: 0, gw: true } : null; return [g, nextDue(you)].filter(Boolean); };
/** The first of them. null: all caught up. */
export const nextUp = (you) => dues(you)[0] || null;
function nextDue(you) {
    if (!you) return null; const w = you.work && you.work[0], s = you.path && !you.path.hold && you.path.steps[0];
    if (w) return { id: "work", t: w.t, when: w.due, go: w.go, open: ["item", w.id] };
    return s && s.ready ? { id: "path", t: s.t, when: "Your next step", go: s.go, open: ["step", s.id] } : null;
}
/** What the pet carries: "2 to do", "Next step", or nothing. */
export const signOf = (you) => { const n = nextUp(you); return !n ? "" : n.gw ? n.when : n.id === "path" ? "Next step" : many(you.work.length) + " to do"; };
/** What the 3D needs to paint their places (js/hall3d.js "you"). */
export const paintOf = (you) => you && { work: you.work.slice(0, 2).map(({ t, ty, due, dated, go }) => ({ t, ty, due, dated, go })), n: you.work.length, hold: !!(you.path && you.path.hold), path: you.path && you.path.steps.map(({ t, n }) => ({ t, n })), stats: { lv: you.stats.lv, xp: you.stats.xp, coins: you.stats.coins, games: you.stats.games }, tokens: you.tokens, look: you.look, pet: you.pet, hd: you.hd, hn: you.hn, au: you.au, title: you.title, me: you.me, walk: you.walk || null, sea: you.sea !== false, noPark: !!you.noPark, live: you.live || "", shut: !!you.shut, sign: signOf(you), ...(you.fair != null && { fair: you.fair === true }) };
/** "your pet", or the small light that leads a student who has none. */
export const guide = (you) => (you && you.pet ? "your pet" : "the light");

/** A few words for a place: under its name in the drawer, and on the "step up" prompt. */
export function brief(id, you, tg) {
    if (id === "class") return tg && tg.open ? "Game open. Step up to join" : "No game right now"; if (id === "duel") return "Start a room or join one"; if (id === "paint") return "Draw and paint by the water"; if (!you) return "";
    if (id === "work") return you.work.length ? some(you.work.length, "thing to do", "things to do") : "All caught up"; if (id === "path") return you.path && you.path.hold ? "On hold" : you.path && you.path.steps.length ? "See your next step" : "Nothing right now";
    if (id === "ward") return you.shut ? "Closed for now" : "Step inside"; if (id === "in") return "Back to the games"; if (id === "town" || id === "out") return "Step outside"; if (id === "ferry") return you.walk ? "Get on board" : "Not running today"; if (id === "zip") return you.fair == null ? "" : you.fair ? "Ride over to the fair" : "Closed for now"; if (LOBBY.test(id)) return "Go in"; if (id === "style") return "Colors and stickers for your page"; if (id in RACK) { const r = rackOf(id, you); return r.got + " of " + r.all + " unlocked"; }
    return id === "store" ? "You have " + some(you.tokens, "token", "tokens") : id === "stats" ? "See how you're doing" : id === "me" ? "Change your character" : "";
}

/** The racks: which tab of Make it yours each one is (js/hubLook.js PART_TABS), the parts on it (js/buddy.js PARTS), and its words. */
export const RACK = { hair: [0, ["h", "e", "m"], "Try on hair, eyes and a smile."], tops: [2, ["t"], "Tees, hoodies, jackets and more, in any color you like."], bottoms: [3, ["b"], "Jeans, joggers, shorts and more."], shoes: [4, ["f"], "Sneakers, boots, slides and more."], hats: [5, ["a"], "Caps, beanies, headphones and more."], glasses: [6, ["g"], "Shades, round frames, goggles and more."], packs: [7, ["x"], "Things for your back: a backpack, a cape, wings."] };
/** How much of a rack this student has opened, and the piece that opens next. "None" isn't a piece. */
export function rackOf(id, you) {
    const list = PARTS.filter((p) => RACK[id][1].includes(p[0])).flatMap((p) => p[2]).filter(([n]) => n !== "None"), shut = list.filter(([, need]) => !earned(need, you && you.me)), how = (n) => (n.xp ? n.xp : n.lv ? 1e4 + n.lv : 2e4);
    const next = shut.sort((a, b) => how(a[1]) - how(b[1]))[0]; return { got: list.length - shut.length, all: list.length, next: next ? next[0] + ": " + needText(next[1]) : "" };
}

export function place(id, you, tg = {}) {
    if (id === "class") return { tag: "Class game", d: tg.msg || (tg.open ? tg.t + ". Everyone starts at the same time, and every right answer hits the class boss." : "When your teacher opens a class game on the board, this gate lights up and you can join from here."), facts: tg.open ? [["In the lobby", some(tg.kids, "student", "students")]] : [], go: tg.open ? [[tg.busy ? "Joining\u2026" : "Join", ["join"]]] : [] };
    if (id === "duel") return { tag: "Challenge", d: "Start a Fact Blitz room, 1v1 or a group of up to 6. Classmates in your class join with your code.", facts: [], go: [["Start a room", ["room", "make"]], ["Join with a code", ["room", "join"]]] };
    if (id === "paint") return { tag: "Your easel", d: "Paint the view, or anything you like. Your pictures stay on this Chromebook.", facts: [], go: [["Start painting", ["paint"]]] };
    if (!you) return { tag: "", d: "", facts: [], go: [] };
    if (id === "ward") return { tag: "Wardrobe", d: you.shut ? SHUT : "Your character, the Store, and everything to try on.", facts: [], go: [] };
    if (id === "town" || id === "out") return { tag: "Outside", d: you.sea === false ? "The Main Lobby, the Wardrobe, and Harbor Park." : "The Main Lobby, the Wardrobe, Harbor Park, and the ferry to My Path.", facts: [], go: [] }; if (id === "in") return { tag: "Arcade", d: "Every game, the leaderboard, and your work.", facts: [], go: [] };   // open doors: you walk through them
    if (LOBBY.test(id)) return { tag: "Main Lobby", d: "The week's board, My work, and a door to every place in town.", facts: [], go: [["Go in", ["lobby", id.slice(4)]]] };
    if (id === "ferry") {
        if (!you.walk) return { tag: "My Path", d: NOWALK, facts: [], go: [] }; const n = Object.values(you.walk.lamps || {}).reduce((s, x) => s + (+x || 0), 0);
        return { tag: "My Path", d: n ? "It goes to your lighthouse. Every island is one skill for the ACAP, and you light it up." : "It goes to your own lighthouse and a sea of islands. Every island is one skill for the ACAP, and you light it up.", facts: n ? [["Lamps lit", many(n)]] : [], go: [["Get on board", ["walk"]], ["See it as a list", ["walk", "flat"]]] };
    }
    if (id === "zip") return { tag: "Fairwinds", d: you.fair === false ? NOFAIR : "Fairwinds is a fair on an island of its own. Climb the stairs, take a seat, and ride over the water to it.", facts: [], go: you.fair ? [["Ride the zip line", ["fair"]]] : [] };
    if (id === "style") return { tag: "Your page", d: "Pick colors, a background, effects and stickers for your Student Hub page.", facts: [], go: [["Style my page", ["studio", "looks"]]] };
    if (id in RACK) { const r = rackOf(id, you); return { tag: "Try it on", d: RACK[id][2] + " Trying on is free.", facts: [["Unlocked", r.got + " of " + r.all]].concat(r.next ? [["Next to open", r.next]] : []), go: [["Try them on", ["studio", RACK[id][0]]]] }; }
    if (id === "work") {
        const L = you.work, late = L.filter((x) => x.late).length, code = L[0] && L[0].code;
        return { tag: "Your assignments", d: !L.length ? "You're all caught up. New work shows up here." : some(L.length, "thing", "things") + " to do" + (late ? ", " + many(late) + " past due" : "") + "." + (code ? " The first one needs the code from the board." : ""), facts: L.slice(0, 3).map((x, i) => [(i ? "" : "Next. ") + x.due, x.t]), go: (L.length ? [[L[0].go, ["item", L[0].id]]] : []).concat([["Open My work", ["view", "work"]]]) };
    }
    if (id === "path") {
        const p = you.path, s = p && !p.hold ? p.steps : [];
        return { tag: "One step at a time", d: p && p.hold ? "Your path is on hold. Your teacher paused it for now." : !s.length ? "Nothing on your path right now. When there's a next skill for you, it shows up here." : s[0].done ? "Nice work. Your next step is on its way." : s[0].why + (s[0].ready ? "" : " It's getting ready for you."), facts: s.slice(0, 3).map((x) => [x.n, x.t]), go: (s[0] && s[0].ready ? [[s[0].go, ["step", s[0].id]]] : []).concat([["Open My path", ["view", "path"]]]) };
    }
    if (id === "stats") {
        const s = you.stats, n = s.next; return { tag: "How you're doing", d: s.lv || s.xp || s.games ? (n ? "Locks you've cracked and what opens next." : "Your locks, XP, coins and games so far.") : "Play Vault Raid or an Arcade game and your numbers start here.",
            facts: [["Locks cracked", many(s.lv)], ["XP", many(s.xp)], ["Coins to spend", many(s.coins)], ["Games played", many(s.games)]].concat(n ? [["Next lock, " + n.pct + "% there", n.t]] : []), go: [["Open My stats", ["view", "stats"]]] };
    }
    if (id === "store") return { tag: "Tokens", d: "Titles, auras, pets and extras for your character." + (you.pet ? "" : " A pet from the Store leads you to what's next."), facts: [["You have", some(you.tokens, "token", "tokens")]], go: [["Open the Store", ["store"]]] };
    return { tag: "Your character", d: "This is you. Change hair, clothes, colors and more.", facts: [], go: [["Make it yours", ["studio", 0]]] };
}
