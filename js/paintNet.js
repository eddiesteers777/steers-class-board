/* ==========================================
   Anchor Board — Paint Pier between Chromebooks in class (Dec 27 2026). No page and no database of its own: the page hands
   it a channel { send(text) } and tells it what the others sent (hear).
   Each Chromebook looks after its own player, and one of them (the lowest seat that is here) the computer players too.
   Everybody else is a "puppet": moved toward what they last said. Whoever fires calls the hit, from what they saw on their
   own screen (so aim is never beaten by a slow network), and the player who was hit decides what it does.
     makeNet({ match, seats: [{ id, nm, team, bot, lk }], meId, skill, channel }) -> { tick(dt), hear(all), note(event), host }
========================================== */
import * as C from "./paintCore.js?v=1";

export const SEND_S = 0.12, KEEP_S = 2, GONE_S = 6, TEXT_MAX = 3000;

export function makeNet({ match: m, seats, meId, skill, channel }) {
    const seen = new Map(), rec = new Map(), outsSeen = new Map(); let wait = 0, sent = "", clock = 0;
    let humans = seats.filter((s) => !s.bot), bots = seats.filter((s) => s.bot); const myShots = new Map(), myClaims = [];
    let claimN = Math.floor(Date.now() / 100) % 1e8, shotN = claimN, host = false;   // start past anything sent before a reload
    const fresh = (id) => rec.has(id) && clock - rec.get(id).at < GONE_S;
    /* the first seat in line that is here looks after the computer players */
    const hostId = () => { for (const s of humans) { if (s.id === meId || fresh(s.id)) return s.id; if (clock < GONE_S) return s.id; } return meId; };
    for (const s of seats) C.addPlayer(m, { id: s.id, nm: s.nm, team: s.team, lk: s.lk || "", own: s.id === meId });
    const me = C.byId(m, meId);
    function takeBots(on) {
        if (on === host) return; host = on;
        for (const b of bots) {
            const p = C.byId(m, b.id); if (!p) continue;
            if (on && !p.own) { const keep = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, outs: p.outs, frozen: p.frozen }; m.players.splice(m.players.indexOf(p), 1); const q = C.addBot(m, { id: b.id, nm: b.nm, team: b.team, skill }); if (rec.has(b.id) || keep.outs) Object.assign(q, keep); }
            else if (!on && p.own) { p.own = false; p.bot = null; }
        }
    }
    /** Something one of mine did: a shot or a hit to pass on. Called for every event of the match. */
    function note(e) {
        if (e.k === "fire") { const p = C.byId(m, e.v); if (p && p.own) { const l = myShots.get(e.v) || []; l.push({ at: clock, q: [++shotN, Math.round(e.x * 100), Math.round(e.y * 100), Math.round(e.z * 100), Math.round(e.yaw * 1000), Math.round(e.pitch * 1000)] }); myShots.set(e.v, l.slice(-5)); } }
        else if (e.k === "claim") { myClaims.push({ at: clock, q: [++claimN, e.v, e.dmg, e.head ? 1 : 0, e.by] }); if (myClaims.length > 8) myClaims.shift(); }
    }
    const recent = (l) => (l || []).filter((x) => clock - x.at < KEEP_S).map((x) => x.q);   // old news has arrived: leaving it out keeps the line small
    function pack() {
        const bs = {}; if (host) for (const b of bots) { const p = C.byId(m, b.id); if (p) { const s = recent(myShots.get(b.id)); bs[b.id] = s.length ? [C.netOf(p), s] : [C.netOf(p)]; } }
        const s = recent(myShots.get(meId)), c = recent(myClaims);
        return JSON.stringify({ h: Math.floor(clock / 2), p: C.netOf(me), ...(s.length ? { s } : {}), ...(c.length ? { c } : {}), ...(host && bots.length ? { b: bs } : {}) });
    }
    /** One player's news: where to head, and any new paint of theirs. */
    function puppet(id, text, shots) {
        const p = C.byId(m, id); if (!p || p.own) return; const s = C.netRead(text); if (!s) return;
        const jump = Math.hypot(s.x - p.x, s.z - p.z) > 6 || (p.frozen && !s.frozen), dt = Math.max(0.05, clock - (p.heardAt || clock - SEND_S));
        if (p.tx != null && !jump) { p.vx = (s.x - p.tx) / dt; p.vz = (s.z - p.tz) / dt; } else { p.vx = p.vz = 0; }
        p.tx = s.x; p.ty = s.y; p.tz = s.z; p.tyaw = s.yaw; p.heardAt = clock; if (jump) { p.x = s.x; p.y = s.y; p.z = s.z; p.yaw = s.yaw; }
        const was = outsSeen.has(id) ? outsSeen.get(id) : null; outsSeen.set(id, s.outs);
        if (was != null && s.outs > was) { m.events.push({ k: "tag", v: id, by: s.by }); }
        if (p.hp < s.hp) m.events.push({ k: "hit", v: id, by: "" });
        Object.assign(p, { pitch: s.pitch, low: s.low, frozen: s.frozen, shield: s.shield, busy: s.busy, outs: s.outs, by: s.by, hp: s.hp });
        const had = seen.get("s:" + id); let top = had || 0;
        for (const q of Array.isArray(shots) ? shots.slice(-5) : []) {
            if (!Array.isArray(q) || !(q[0] > 0)) continue; top = Math.max(top, q[0]); if (had == null || q[0] <= had) continue;
            const yaw = q[4] / 1000, pitch = q[5] / 1000, [dx, dy, dz] = C.dirOf(yaw, pitch), V = C.TUNE.speed;
            m.balls.push({ n: ++m.seq, by: id, x: q[1] / 100, y: q[2] / 100, z: q[3] / 100, vx: dx * V, vy: dy * V, vz: dz * V, age: 0.03, live: true });
        }
        seen.set("s:" + id, top);
    }
    function claims(from, list) {
        const key = "c:" + from, had = seen.get(key); let top = had || 0;
        for (const q of Array.isArray(list) ? list : []) {
            if (!Array.isArray(q) || !(q[0] > 0)) continue; top = Math.max(top, q[0]); if (had == null || q[0] <= had) continue;
            const p = C.byId(m, q[1]), by = C.byId(m, q[4]); if (p && p.own && by && C.enemies(m, by, p)) C.damage(m, p, q[4], q[2] === C.TUNE.headDmg ? C.TUNE.headDmg : 1, !!q[3]);
        }
        seen.set(key, top);
    }
    return {
        get host() { return host; },
        note,
        /** The yard changed: somebody came in late, or a name was freed. */
        seats(list) {
            const want = new Set(list.map((s) => s.id));
            for (const p of m.players.slice()) if (p.id !== meId && !want.has(p.id)) m.players.splice(m.players.indexOf(p), 1);
            for (const s of list) if (!C.byId(m, s.id)) C.addPlayer(m, { id: s.id, nm: s.nm, team: s.team, lk: s.lk || "", own: false }); else C.byId(m, s.id).team = s.team;
            humans = list.filter((s) => !s.bot); bots = list.filter((s) => s.bot); host = false; for (const b of bots) { const p = C.byId(m, b.id); if (p) { p.own = false; p.bot = null; } }
        },
        /** all: { seat id: text } as the channel has it now. */
        hear(all) {
            for (const [id, text] of Object.entries(all || {})) {
                if (id === meId || !humans.some((s) => s.id === id) || typeof text !== "string" || text.length > TEXT_MAX) continue;
                const had = rec.get(id); if (had && had.text === text) continue;
                let d = null; try { d = JSON.parse(text); } catch (e) { continue; }
                rec.set(id, { text, at: clock });
                puppet(id, d.p, d.s); claims(id, d.c);
                if (d.b && id === hostId()) for (const b of bots) if (d.b[b.id]) puppet(b.id, d.b[b.id][0], d.b[b.id][1]);
            }
        },
        tick(dt) {
            clock += dt; takeBots(hostId() === meId);
            const k = Math.min(1, dt * 14);
            for (const p of m.players) {
                if (p.own || p.tx == null) continue;
                const lead = Math.min(0.15, clock - (p.heardAt || clock));
                p.x += (p.tx + p.vx * lead - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz + p.vz * lead - p.z) * k;
                let d = (p.tyaw - p.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; p.yaw += d * k;
            }
            if ((wait -= dt) > 0) return; wait = SEND_S;
            const t = pack(); if (t === sent) return; sent = t; channel.send(t);   // standing still sends only the "still here" count, every 2 seconds
        },
    };
}
