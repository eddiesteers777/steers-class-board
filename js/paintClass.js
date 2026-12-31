/* ==========================================
   Anchor Board — Paint Pier for a whole class (Dec 27 2026): who plays in which yard. No page, no database.
   A class of thirty doesn't fit one yard or one Chromebook's picture, so the Remote (js/arenaLive.js) splits it into yards of
   up to eight; computer players fill a thin one. players: { id: { nm, lk, tm (team 0 or 1), mt (yard, from 1) } }.
========================================== */
import { BOT_NAMES } from "./paintCore.js?v=1";

export const YARD = 8, LEAST = 6;
const ids = (players) => Object.keys(players).sort();
export const mates = (players, mt) => ids(players).filter((id) => players[id].mt === mt);
/** The smaller of the two teams, for somebody new. */
export function side(players, me) { let a = 0, b = 0; for (const id of ids(players)) { if (id === me) continue; if (players[id].tm === 1) b++; else if (players[id].tm === 0) a++; } return b < a ? 1 : 0; }
/** Everybody into yards at the start, teams spread evenly. */
export function assign(players, teams) {
    const all = ids(players), n = Math.max(1, Math.ceil(all.length / YARD));
    const lines = teams ? [all.filter((id) => !players[id].tm), all.filter((id) => players[id].tm === 1)] : [all];
    let at = 0; for (const l of lines) for (const id of l) players[id].mt = 1 + (at++ % n);
}
/** Somebody who came in late: the emptiest yard with room on their side, or a new one. */
export function place(players, me, teams) {
    const p = players[me], count = new Map(); if (p.mt) return;
    for (const id of ids(players)) { const q = players[id]; if (id === me || !q.mt) continue; const c = count.get(q.mt) || [0, 0, 0]; c[0]++; c[1 + (q.tm === 1 ? 1 : 0)]++; count.set(q.mt, c); }
    const fit = [...count].filter(([, c]) => c[0] < YARD && (!teams || c[1 + (p.tm === 1 ? 1 : 0)] < YARD / 2)).sort((a, b) => a[1][0] - b[1][0]);
    p.mt = fit.length ? fit[0][0] : Math.max(0, ...count.keys()) + 1;
}
/** A yard's seats: its students, then computer players to even it up. In free for all, every seat has its own color. */
export function seats(players, mt, teams) {
    const out = mates(players, mt).map((id) => ({ id, nm: players[id].nm, team: players[id].tm === 1 ? 1 : 0, lk: players[id].lk || "" }));
    const bot = (team) => { const i = out.filter((s) => s.bot).length; out.push({ id: "bot-" + mt + "-" + i, nm: BOT_NAMES[((mt - 1) * 3 + i) % BOT_NAMES.length], team, bot: 1 }); };
    if (teams) { const have = (t) => out.filter((s) => s.team === t).length, each = Math.max(LEAST / 2, have(0), have(1)); for (const t of [0, 1]) while (have(t) < each) bot(t); }
    else while (out.length < LEAST) bot(0);
    if (!teams) out.forEach((s, i) => { s.team = i; });
    return out;
}
