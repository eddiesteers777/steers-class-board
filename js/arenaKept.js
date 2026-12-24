/* ==========================================
   Anchor Board — Live Arena: the referee's record of one student (Dec 24, 2026)

   The whole game is saved every few seconds (rooms/{code}/s/_host). Between two of those, each student's update also carries
   the referee's own record of that student (rooms/{code}/s/_p_{student}), in the same write, so a Remote that takes over
   starts from exactly what each student last saw. Before this, a takeover put a class back by up to 4 seconds.
   Only the teacher can read these (database.rules.json); they go when the room is closed.
   Block Drop, Number Merge and Safe Grid only: the other games save everything in one write already.
   Tests: tools/arena/kept.test.mjs, tools/arena/arena-takeover-e2e.mjs
========================================== */
const KEEP_LOG = 12;
/** One student's record: v is the update it went with (it counts up), p the student (the last few answers only; the order of their questions never changes, so it stays out), tb their team's board when it is shared. */
export function keptOf(p, v, tb) { const r = Object.assign({}, p, { lg: (p.lg || []).slice(-KEEP_LOG) }); delete r.ord; return Object.assign({ v, p: r }, tb ? { tb } : {}); }
/** Bring a saved game up to date with the records newer than it: recs = { studentId: record or null }. Returns how many were newer. */
export function useKept(g, recs) {
    const newer = Object.keys(recs).filter((id) => recs[id] && recs[id].p && g.players[id] && +recs[id].v > (+g.sv || 0)).sort((a, b) => recs[a].v - recs[b].v);
    newer.forEach((id) => {
        const was = g.players[id], r = recs[id], add = Math.max(0, (+r.p.n || 0) - (+was.n || 0));
        g.players[id] = Object.assign({}, was, r.p, { ord: was.ord, lg: (was.lg || []).concat(add ? (r.p.lg || []).slice(-add) : []).slice(-150) });
        if (r.tb) { g.tb = g.tb || {}; g.tb[+r.p.tm || 0] = r.tb; }
    });
    if (newer.length) g.sv = +recs[newer[newer.length - 1]].v;
    return newer.length;
}
