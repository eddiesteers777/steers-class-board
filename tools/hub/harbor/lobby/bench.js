/* The main lobby by itself, to try (Anchor Harbor piece 3). Not hosted: build.mjs puts it in one folder. The page and the room are the real ones (js/lobbyPage.js, js/lobbyRoom.js);
   only the student, the week and the teacher's switches along the bottom are made up. Nothing is saved or sent. */
import { makeLobby } from "../../../../js/lobbyPage.js?v=11";
const $ = (id) => document.getElementById(id), on = (id) => $(id).checked, out = $("out"), NAME = { ward: "The Wardrobe is through this door", work: "My work opens here", ferry: "The ferry leaves from here", arcade: "The Arcade is across the square", town: "Out on the square" }, PIC = { ferry: "ferry", town: "town", ward: "ward", arcade: "arcade" };
const DAYS = [["Mon", "Ratios and rates review"], ["Tue", "Guided notes: unit rates", "", "I can find the unit rate from a table or graph.", ["Bell ringer", "Guided notes: unit rates", "Partner practice", "Exit ticket"]], ["Wed", "Practice stations and review"], ["Thu", "Quiz: ratios and unit rates", "Quiz"], ["Fri", "Graph proportional lines"]].map(([d, l, tag = "", lt = "", steps = []]) => ({ d, l, tag, lt, steps, off: false, note: "" }));
const TEACHER = "Your teacher closed it for now.", AG = { h: "week", monday: "2027-01-11", days: DAYS }; let seen = "", from = "", lob = null;
const ctx = {
    now: () => ({ nm: "Avery", per: "2nd", pet: "pe-slime", ag: AG, day: "2027-01-12", seen, live: on("live") ? { go: "Join live notes", t: "Live notes are open" } : null, todo: "2 to do", path: !on("nopath"), town: true, doors: { ward: on("ward") ? TEACHER : "", ferry: on("ferry") ? TEACHER : "", arcade: on("arcade") ? TEACHER : "", work: "" } }),
    get from() { const f = from; from = ""; return f; }, seen: (h) => { seen = h; }, out: null, pick: (id) => leave(NAME[id], id), join: async () => { leave("Live notes open here", "work"); },
};
function leave(words, id) { if (!lob) return; lob.close(); lob = null; from = id === "town" ? "ferry" : id; out.querySelector("h1").textContent = words; out.style.backgroundImage = PIC[id] ? 'url("art/harbor/' + PIC[id] + '.webp")' : ""; out.hidden = false; out.querySelector("button").focus(); }
const back = () => { out.hidden = true; if (!lob) lob = makeLobby(ctx); };
out.querySelector("button").onclick = back; $("set").addEventListener("change", () => { if (lob) lob.sync(); }); $("again").onclick = () => { seen = ""; if (lob) { lob.close(); lob = null; } back(); }; back();
