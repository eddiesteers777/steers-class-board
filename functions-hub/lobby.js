/* ==========================================
   Anchor Board — the Student hub's main lobby, the server's part (Dec 23 2026, Eddie: "a main lobby room and then everything disperses from
   there ... I can close off each of those"). Nothing here reads or writes by itself: hub.js hands it the documents.

   agendaOf(index, week, cls, day)  the week as students already see it on the class page (pub/{uid} and pub/{uid}/weeks/{id}, js/publish.js: no
                                    answers in it), cut down to what the lobby's board shows. Never read from the teacher's own plan, which has answers.
   liveNow(docs, per, t)            what the teacher has open for this period right now: a class game, a review game, live notes.
   doorsOf / shutAll / openAgain    the doors: the same switches as before (hubTeach arcOff, mpOff, wardOff), read and changed together, and Harbor Park (parkOff, Dec 24), which is out on
                                    the Arcade's side of town: closed whenever the Arcade is. The fair's island (fairOn, Dec 24, QUEUE 387) is the other way round: closed for
                                    every class until the teacher opens it.
   areaOf / setArea / reachOf       which part of the 3D world a class has (hubTeach area, Dec 26, QUEUE 400). Eddie: "they spawn into that specific room or area, but they can't go
                                    anywhere else ... I can just toggle it on for specific class, or I can just not mess with it at all". Nothing set: the hub's own page and its games, no 3D.
========================================== */
const DAY = 864e5, NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri"];
/** Plain words: no tags, no long runs. */
const words = (x, max = 90) => { const t = String(x == null ? "" : typeof x === "object" ? x.t || x.text || "" : x).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(); return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, "") + "\u2026" : t; };
const list = (x) => (Array.isArray(x) ? x : x && Array.isArray(x._a) ? x._a : []);
const dayNo = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || "")); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : NaN; };
/** A day with a quiz or test on it: "Quiz", "Test" or "". A day spent getting ready for one, or fixing one, isn't one. */
export function tagOf(line) { const s = String(line || ""); if (/\b(review|practice|prep|prepare|study|correct\w*|retake|ready|before|after|return|go over)\b/i.test(s)) return ""; return /\btest\b/i.test(s) ? "Test" : /\bquiz\b/i.test(s) ? "Quiz" : ""; }
/** The posted week a day falls in, from the class page's index: { id, monday } or null. The weekend before counts, so Sunday night shows what is coming. */
export function weekFor(index, day) {
    const n = dayNo(day); if (!isFinite(n)) return null; let hit = null;
    for (const w of list(index && index.weeks)) { const m = dayNo(w && w.monday); if (!isFinite(m) || typeof w.id !== "string" || !/^[\w-]{1,60}$/.test(w.id)) continue; if (n >= m - 2 && n <= m + 4 && (!hit || m > dayNo(hit.monday))) hit = w; }
    return hit ? { id: hit.id, monday: hit.monday } : null;
}
/** What the board shows, or null: { id, monday, dates, days: [{ d, l, tag, off, lt, steps, note }], h }. h changes when the week does or when a quiz or test moves, so the question is asked again only then. */
export function agendaOf(week, cls) {
    const c = week && week.classes && typeof week.classes === "object" ? week.classes[cls] : null; if (!c || !isFinite(dayNo(week.monday))) return null;
    const src = list(c.days).slice(0, 5); if (!src.length) return null;
    const days = NAMES.map((d, i) => { const q = src[i] || {}, l = words(q.agendaLine || q.short || q.title, 80), off = /\bno school\b/i.test(l) || !src[i]; return { d, l: l || (off ? "No school" : "Nothing posted yet"), tag: off ? "" : tagOf(l), off, lt: words(q.lt || c.weekLT, 120), steps: list(q.agenda).map((s) => words(s, 60)).filter(Boolean).slice(0, 5), note: words(list(q.reminders)[0], 60) }; });
    if (!days.some((d) => d.l && d.l !== "Nothing posted yet" && !d.off)) return null;
    return { id: week.id || "", monday: week.monday, dates: words(week.dates, 40), days, h: week.monday + ":" + days.map((d, i) => (d.tag ? i + d.tag[0] : "")).join("") };
}
const GAMES = { room: /^(lobby|play)$/, arena: /^(lobby|open|play|count|run)$/ };
/** docs: { go (core.js tgState of the class game), room, arena, notes }. -> { k, t, code? } or null. code never leaves the server without a sign-in. */
export function liveNow(docs, per, t) {
    const near = (d, ms) => t - Math.max(+d.hb || 0, +d.at || 0) < ms, mine = (d) => d && typeof d === "object" && d.per === per, code = (d) => /^\d{6}$/.test(String(d.code || ""));
    if (docs.go && (docs.go.st === "lobby" || docs.go.st === "count")) return { k: "game", t: "Class game" };
    const r = docs.room; if (mine(r) && code(r) && GAMES.room.test(r.status) && near(r, 2 * 3600e3)) return { k: "room", t: "Review game", code: String(r.code) };
    const a = docs.arena; if (mine(a) && code(a) && GAMES.arena.test(a.status) && near(a, 2 * 3600e3)) return { k: "arena", t: words(a.title, 40) || "Live Arena", code: String(a.code) };
    const n = docs.notes; if (mine(n) && code(n) && n.status === "open" && near(n, 3 * 3600e3)) return { k: "notes", t: "Live notes", code: String(n.code) };
    return null;
}
const FIELD = { arc: "arcOff", mp: "mpOff", wd: "wardOff", pk: "parkOff", fr: "fairOn" }, SHUT = Object.fromEntries(Object.keys(FIELD).map((k) => [k, false]));
/** The fair (Dec 24) starts closed: its list says who has it open. The others start open: their lists say who has them closed. */
const starts = (k) => k !== "fr";
export const DOORS = Object.keys(FIELD);
const mapOf = (teach, k) => { const m = teach && teach[FIELD[k]]; return m && typeof m === "object" ? m : {}; };
/** Which doors are open for a period: { arc, mp, wd, pk, fr }. */
export const doorsOf = (teach, per) => Object.fromEntries(DOORS.map((k) => [k, starts(k) ? mapOf(teach, k)[per] !== true : mapOf(teach, k)[per] === true]));
const put = (teach, per, on) => { const out = Object.assign({}, teach || {}); DOORS.forEach((k) => { if (typeof on[k] !== "boolean") return; const m = Object.assign({}, mapOf(out, k)); if (on[k] === starts(k)) delete m[per]; else m[per] = true; out[FIELD[k]] = m; }); return out; };
/** Change some of the doors. Changing one by hand forgets what "Everyone to the lobby" had put away. */
export function setDoors(teach, per, on) { const out = put(teach, per, on), was = Object.assign({}, out.doorWas); delete was[per]; out.doorWas = was; return out; }
/** Everyone to the lobby: all of them closed, and how they were is kept for openAgain. */
export function shutAll(teach, per) { const now = doorsOf(teach, per), out = put(teach, per, SHUT), was = Object.assign({}, out.doorWas); const a = areaOf(teach, per); if (!calledIn(teach, per) && (DOORS.some((k) => now[k]) || a)) was[per] = Object.assign(now, a && { ar: a }); out.doorWas = was; if (a && a !== "all") { out.area = Object.assign({}, out.area); delete out.area[per]; } return out; }   // a class with the whole town stays in its lobby, with the doors shut
/** Open the doors again: as they were before; when nothing was kept, the way they start. A door that starts closed opens only if it was open, or still is. */
export function openAgain(teach, per) { const q = teach && teach.doorWas && teach.doorWas[per], was = q && typeof q === "object" ? q : {}, now = doorsOf(teach, per); const out = setDoors(teach, per, Object.fromEntries(DOORS.map((k) => [k, starts(k) ? was[k] !== false : was[k] === true || now[k]]))); if (AREAS.includes(was.ar)) out.area = Object.assign({}, out.area, { [per]: was.ar }); return out; }
/* ---------- the 3D world, by class (Dec 26) ---------- */
/** arc, pk, fr: only the Arcade, Harbor Park or the fair: they start there and nothing else opens. go: quick travel, one place at a time from a page of places. all: the whole town, walked from the main lobby. */
export const ONLY = ["arc", "pk", "fr"], AREAS = [...ONLY, "go", "all"];
/** What this period has: one of AREAS, or "" (the hub's page, the way every class starts). */
export const areaOf = (teach, per) => { const a = teach && teach.area && typeof teach.area === "object" ? teach.area[per] : ""; return AREAS.includes(a) ? a : ""; };
/** a: one of AREAS, or "" for none. If everyone had been called in, the doors open again first. */
export function setArea(teach, per, a) { const out = calledIn(teach, per) ? openAgain(teach, per) : Object.assign({}, teach || {}), m = Object.assign({}, out.area); if (AREAS.includes(a)) m[per] = a; else delete m[per]; out.area = m; return out; }
/** What a student in this period can really use, whatever page they came from: { arc, mp, wd, pk, fr }. One area is that area and nothing else, whatever the doors say. On the hub's own page the park's and
    the fair's games are in the Arcade's list, so they go with the Arcade. */
export function reachOf(teach, per) { const a = areaOf(teach, per), d = doorsOf(teach, per); if (ONLY.includes(a)) return Object.fromEntries(DOORS.map((k) => [k, k === a])); return Object.assign({}, d, a ? { pk: d.arc && d.pk, fr: d.arc && d.fr } : { pk: d.arc, fr: d.arc }); }
/** The doors as a student's page hears them: a class with one area has the others closed, so a page from before areas keeps them out too. */
export const doorsFor = (teach, per) => (ONLY.includes(areaOf(teach, per)) ? reachOf(teach, per) : doorsOf(teach, per));
/** Is there anything to play in at all: the Arcade's page, or the one area they have? */
export const plays = (r) => r.arc || r.pk || r.fr;
/** Is everything closed because the teacher called everyone to the lobby? */
export const calledIn = (teach, per) => !!(teach && teach.doorWas && teach.doorWas[per]) && ["", "all"].includes(areaOf(teach, per)) && DOORS.every((k) => k === "pk" || !doorsOf(teach, per)[k]);   // the park goes with the Arcade
/** "Bring the class in" lasts this long: a Chromebook opened later isn't carried off by an old tap. */
export const BRING_MS = 3 * 60e3;
export function bringOf(teach, per, t) { const b = teach && teach.bring && teach.bring[per]; return b && typeof b === "object" && typeof b.k === "string" && t - (+b.at || 0) < BRING_MS ? { k: b.k, at: +b.at } : null; }

/* A door closing on a student mid-game keeps what they had: their page hears about it within about 20 seconds and sends the round. */
export const GRACE_MS = 5 * 60e3;
export function shutTimes(teach, per, was, is, t) { const all = Object.assign({}, teach && teach.shutAt), mine = Object.assign({}, all[per]); for (const k of DOORS) { if (is[k]) delete mine[k]; else if (was[k]) mine[k] = t; } all[per] = mine; return all; }
export const justShut = (teach, per, k, t) => { const at = teach && teach.shutAt && teach.shutAt[per] && +teach.shutAt[per][k]; return at > 0 && t - at >= 0 && t - at < GRACE_MS; };
