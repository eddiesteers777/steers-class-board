// Card check on the board (Dec 9): what the board accepts from board/cards, and when the box goes away.
// Run: node tools/board/cardsboard.test.mjs
import { cleanCards, showing } from "../../js/cardsBoard.js";
let fails = 0; const ok = (c, what) => { console.log((c ? "PASS " : "FAIL ") + what); if (!c) fails++; };
const now = 1_800_000_000_000;
ok(cleanCards(null) === null && cleanCards({ on: 0, n: [1, 2, 3, 4] }) === null, "off or empty shows nothing");
const c = cleanCards({ on: 1, at: now, per: "1st", n: [5, "4", -2, 99999], in: 9, of: 22, key: "", pct: 60 });
ok(c && c.n.join() === "5,4,0,999", "counts are whole numbers from 0 to 999");
ok(c.key === "" && c.pct === null, "no answer, no percent, until the teacher shows it");
const k = cleanCards({ on: 1, at: now, n: [5, 4, 3, 2], in: 14, of: 22, key: "B", pct: 28.6 });
ok(k.key === "B" && k.pct === 29, "a shown answer and its percent come through");
ok(cleanCards({ on: 1, n: [1, 1, 1, 1], key: "<b>" }).key === "", "a key that isn't A to D is dropped");
ok(!("names" in cleanCards({ on: 1, n: [1, 0, 0, 0], names: ["x"] })), "names never come through");
ok(showing(c, now + 60_000) && !showing(c, now + 21 * 60_000), "the box leaves 20 minutes after the last update");
console.log(fails ? fails + " failed" : "all passed"); process.exit(fails ? 1 : 0);
