/* ==========================================
   Anchor Board — the camera that follows a kart (Dec 26 2026, QUEUE 404). Numbers only: js/kartView.js gives them to three.js, and node can test that it never goes under the ground.
   It hangs on a spring behind where the kart is GOING, not where it points, so in a drift the kart turns under it. It opens up with speed, gives a little push back on a boost, dips on a landing, comes through tunnels
   without touching the roof, and tips down over a big jump so the landing is in the picture.
     makeCamera(world) -> cam      cam.step(p, k, dt, o) -> { x, y, z, tx, ty, tz, fov, roll }      p: the smoothed place (js/kartCore.js between); k: the kart; o: { near, shake, calm, back (look behind), aspect, shot }
       shot: null, or { kind: "grid", u (0 to 1 through the countdown) } | { kind: "finish", t } | { kind: "turn", yaw, dist, up } (the garage and photos: the page turns it)
       cam.cut(p, k)               go there at once (a new start); cam.kick(hard)       a knock; cam.dip(hard)       a landing
========================================== */
import { TUNE } from "./kartCore.js?v=3";
import { U } from "./kartMap.js?v=1";
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, u) => a + (b - a) * u, smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); }, ease = (r, dt) => 1 - Math.exp(-r * dt);
export function makeCamera(world) {
    const out = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, fov: 60, roll: 0 }, G = {}; let yaw = 0, h = 0, rise = 0, fov = 60, back = 0, fast = 0, dip = 0, dipV = 0, shake = 0, time = 0, pull = 1, first = true, over = 0, roll = 0, high = 0;
    /** Never under the ground, a bridge or a ramp, and never through a tunnel's roof. */
    let lifted = 0, tube = null; function clear(x, z, y, ky) { if (tube) { const r = tube.road, q = r.near(x, z, tube.s); for (const [a, c] of r.tubes) if (r.gap(a, q.s) > -260 && r.gap(q.s, c) > -420) return clamp(y, r.y(q.s) + 60, r.y(q.s) + 235); } const g = world.surface(x, z, Math.max(y, ky) + 40, G); if (g.y > ky + 260) return Math.max(y, ky + 60); return Math.max(y, g.y + 52); }
    function step(p, k, dt, o = {}) {
        time += dt; const s = o.shot, sp = Math.abs(k.v), u = clamp(sp / TUNE.top, 0, 1.3);
        if (s && s.kind !== "grid") return around(p, dt, o, s);
        const ahead = k.v > 90 ? k.yaw + wrap(k.dir - k.yaw) * 0.72 : k.yaw, slow = k.up ? 1 : 0.45; if (first) { yaw = ahead; h = p.y; fov = 60; }
        yaw += wrap(ahead - yaw) * ease((k.v > 90 ? mix(3.4, 6.2, Math.min(1, u)) : 2.6) * slow, dt); h += (p.y - h) * ease(k.up ? 15 : 8.5, dt);
        // the slope under it, along the way it looks: the camera leans with the road
        const sy = Math.sin(yaw), cy = Math.cos(yaw), g = k.up ? clamp(-(p.nx * sy + p.nz * cy) / (p.ny || 1), -0.5, 0.5) : 0; rise += ((k.up ? g : clamp(k.vy / 4200, -0.34, 0.12)) - rise) * ease(k.up ? 5 : 2.6, dt);
        const off = k.up ? 0 : clamp((p.y - world.surface(p.x, p.z, p.y, G).y - 90) / 700, 0, 1); high += (off - high) * ease(off > high ? 3 : 5, dt);   // high over the ground: further back, looking down
        back += ((k.boost > 0 ? 1 : 0) - back) * ease(k.boost > 0 ? 9 : 2.6, dt); fast += (Math.min(1, u) - fast) * ease(2.2, dt); over += ((o.back ? 1 : 0) - over) * (o.back ? 1 : ease(20, dt));
        const near = o.near ? 0.74 : 1, D = (5.35 * U + 0.5 * U * fast + 0.75 * U * back * (o.calm ? 0.3 : 1) + 2.4 * U * high) * near, Hh = (2.3 * U + 1.7 * U * high) * (o.near ? 0.8 : 1);
        const wide = o.aspect && o.aspect < 1 ? 16 : 0, want = 57 + wide + (o.calm ? 3 : 8.5) * fast ** 2 + (o.calm ? 0 : 8) * back; fov += (want - fov) * ease(want > fov ? 9 : 3, dt);
        // springs for landings and knocks
        dipV += (-dip * 190 - dipV * 17) * dt; dip += dipV * dt; shake = Math.max(0, shake - dt * 2.4); const rough = o.shake && !o.calm ? (k.up ? clamp(sp / TUNE.top, 0, 1) * (ROUGH[k.kind] || 0) * 1.5 : 0) + shake * shake * 9 : 0;
        const a = yaw + over * Math.PI, sa = Math.sin(a), ca = Math.cos(a), lift = over > 0.5 ? -rise : rise; let d = D * pull, x = p.x - sa * d, z = p.z - ca * d, y = h + Hh - lift * d * 0.72 + dip;
        // something solid in between: closer, quickly; and slowly back again
        const hit = world.solids.hit(x, z, y - 10, 26); let to = 1; if (hit) { for (to = 0.86; to > 0.42; to -= 0.14) if (!world.solids.hit(p.x - sa * D * to, p.z - ca * D * to, y - 10, 26)) break; } pull += (to - pull) * ease(to < pull ? 16 : 2.5, dt);
        tube = k.road && k.road.tubes.length && k.y < k.road.y(k.s) + 300 ? k : null;   // in a tunnel, or just out of one: its floor counts, not the hill over its mouth
        { const need = Math.max(0, clear(x, z, y, p.y) - y); lifted = need > lifted ? Math.min(need, lifted + Math.max(6, need * 0.35)) : lifted + (need - lifted) * ease(5, dt); y += Math.max(lifted, Math.min(need, need - 22)); } if (k.road && k.up && world.part(k.road, k.s) === 2) y = Math.min(y, p.y + 175);
        const L = 3.6 * U, tx = p.x + sa * L * 0.55, tz = p.z + ca * L * 0.55, ty = h + 66 + lift * L * 1.25 + dip * 0.6 - high * 120;
        roll += (clamp(-k.turn * 0.018 - k.drift * 0.012, -0.05, 0.05) * (o.calm ? 0 : 1) - roll) * ease(4, dt); const n1 = Math.sin(time * 61) * Math.sin(time * 23.7), n2 = Math.sin(time * 53 + 1) * Math.cos(time * 19.3);
        out.x = x + ca * n1 * rough; out.y = y + n2 * rough; out.z = z - sa * n1 * rough; out.tx = tx; out.ty = ty; out.tz = tz; out.fov = fov; out.roll = roll; first = false;
        if (s) { const v = smooth(s.u), q = yaw + mix(2.5, 0, v), e = mix(3.4 * U, D, v), X = p.x - Math.sin(q) * e, Z = p.z - Math.cos(q) * e, Y = clear(X, Z, p.y + mix(56, Hh, v), p.y); out.x = X; out.y = Y; out.z = Z; out.tx = mix(p.x, tx, v); out.tz = mix(p.z, tz, v); out.ty = mix(p.y + 46, ty, v); out.fov = mix(46, fov, v); out.roll = 0; }
        return out;
    }
    /** Round the kart: after the finish, in the garage, for a photo. */
    const at = { x: 0, y: 0, z: 0 };   // where the kart was: the picture travels along, so a kart that rolls on stays in it
    function around(p, dt, o, s) { const a = s.kind === "finish" ? p.yaw + 2.5 + (o.calm ? 0 : s.t * 0.22) : s.yaw, d = (s.dist || 4.6 * U), up = s.up != null ? s.up : 1.35 * U, x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d, q = first ? 1 : ease(s.kind === "finish" ? 2.6 : 9, dt), y = clear(x, z, p.y + up, p.y), mx = p.x - at.x, my = p.y - at.y, mz = p.z - at.z;
        if (!first && Math.hypot(mx, my, mz) < 200) { out.x += mx; out.tx += mx; out.y += my; out.ty += my; out.z += mz; out.tz += mz; } at.x = p.x; at.y = p.y; at.z = p.z; out.x = mix(out.x, x, q); out.y = mix(out.y, y, q); out.z = mix(out.z, z, q); out.tx = mix(out.tx, p.x + (s.side || 0) * Math.cos(a), q); out.ty = mix(out.ty, p.y + 44, q); out.tz = mix(out.tz, p.z - (s.side || 0) * Math.sin(a), q); out.fov += ((s.fov || 50) - out.fov) * q; out.roll = 0; first = false; yaw = p.yaw; h = p.y; return out; }
    return { step, cut(p, k) { first = true; pull = 1; lifted = 0; dip = dipV = shake = rise = over = back = high = 0; fast = clamp(Math.abs(k.v) / TUNE.top, 0, 1); yaw = k.yaw; h = p.y; }, kick(v) { shake = Math.min(1, shake + v); }, dip(v) { dipV -= Math.min(420, v * 26); }, yaw: () => yaw };
}
const ROUGH = { dirt: 0.25, grass: 0.5, sand: 0.35, rock: 1, curb: 1, wood: 0.3, stone: 0.15, shallow: 0.2 };
