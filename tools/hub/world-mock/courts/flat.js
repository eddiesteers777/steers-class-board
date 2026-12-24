/* Mock-up only: the four new places on the 2D map (../map/draw.js, ?view=courts), in town units, from the same plan.js the 3D island uses. */
import { REAL, SHORT, SCALE, VOLLEY as V, TENNIS as T, BASEBALL as B, TRACK as K, PLOTS, WALKS } from "./plan.js";
const SHW = 'filter="url(#shs)"', line = (w = 9, c = "#fff") => `fill="none" stroke="${c}" stroke-width="${w}"`;
const box = (x0, z0, x1, z1, more) => `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" ${more}/>`;

/** The ground, the lines and the nets. */
export function courtsGround({ NAVY, AMBER, STONE, STONED, WOOD }) {
    let s = ""; for (const [a, b, c, d] of WALKS) s += box(a, b, c, d, `fill="${STONE}" stroke="${STONED}" stroke-width="6"`);
    { const [a, b, c, d] = PLOTS[0]; s += `<g ${SHW}>${box(a, b, c, d, `rx="14" fill="#F7E6BE" stroke="${WOOD}" stroke-width="16"`)}</g>` + box(V.cx - V.hw, V.cz - V.hl, V.cx + V.hw, V.cz + V.hl, line(10, NAVY)); const e = V.hw + REAL.volley.post * SCALE.volley; s += `<path d="M${V.cx - e},${V.cz}H${V.cx + e}" stroke="#fff" stroke-width="16"/><path d="M${V.cx - e},${V.cz}H${V.cx + e}" stroke="${NAVY}" stroke-width="5"/><circle cx="${V.cx - e}" cy="${V.cz}" r="14" fill="${NAVY}"/><circle cx="${V.cx + e}" cy="${V.cz}" r="14" fill="${NAVY}"/>`;
      for (const [x, z, c1] of [[1300, V.cz - V.hl - 48, NAVY], [1624, V.cz - V.hl - 52, AMBER]]) s += `<g ${SHW}><circle cx="${x}" cy="${z}" r="46" fill="${c1}" stroke="#fff" stroke-width="8"/><path d="M${x - 46},${z}H${x + 46}M${x},${z - 46}V${z + 46}" stroke="#fff" stroke-width="7"/></g>`; }
    { const [a, b, c, d] = PLOTS[1], { cx, cz, hw, hs, hl, sv } = T, e = hw + REAL.tennis.post * SCALE.tennis; s += `<g ${SHW}>${box(a, b, c, d, 'rx="8" fill="#9C5231"')}</g>` + box(cx - hw, cz - hl, cx + hw, cz + hl, 'fill="#C87A50" stroke="#fff" stroke-width="8"') + `<path d="M${cx - hs},${cz - hl}V${cz + hl}M${cx + hs},${cz - hl}V${cz + hl}M${cx - hs},${cz - sv}H${cx + hs}M${cx - hs},${cz + sv}H${cx + hs}M${cx},${cz - sv}V${cz + sv}" ${line(8)}/><path d="M${cx - e},${cz}H${cx + e}" stroke="${NAVY}" stroke-width="13"/><path d="M${cx - e},${cz}H${cx + e}" stroke="#fff" stroke-width="5"/>`; }
    { const [a, b, c, d] = PLOTS[2], [hx, hz] = B.home, q = (r) => `M${hx},${hz}V${hz - r}A${r},${r} 0 0 0 ${hx - r},${hz}Z`; s += `<g ${SHW}>${box(a, b, c, d, 'rx="12" fill="#4B8F40"')}</g><path d="${q(B.fence)}" fill="#5DB553"/>`;
      const f = SCALE.baseball, R = REAL.baseball, px = hx - B.pitch / Math.SQRT2, pz = hz - B.pitch / Math.SQRT2, m = (R.moundAt * f) / Math.SQRT2, dirt = 'fill="#CF9D6B"'; s += `<path d="M${hx},${hz}V${pz - Math.sqrt(B.arc ** 2 - (hx - px) ** 2)}A${B.arc},${B.arc} 0 0 0 ${px - Math.sqrt(B.arc ** 2 - (hz - pz) ** 2)},${hz}Z" ${dirt}/><clipPath id="fair"><path d="${q(B.fence)}"/></clipPath>` + box(hx - (90 - R.grass) * f, hz - (90 - R.grass) * f, hx - R.grass * f, hz - R.grass * f, 'fill="#5DB553"');
      s += `<g clip-path="url(#fair)">${[[0, B.base], [B.base, B.base], [B.base, 0]].map(([a1, b1]) => `<circle cx="${hx - a1}" cy="${hz - b1}" r="${B.round}" ${dirt}/>`).join("")}</g><circle cx="${hx}" cy="${hz}" r="${B.plate}" ${dirt}/><circle cx="${hx - m}" cy="${hz - m}" r="${B.mound}" fill="#DDB183" stroke="#B98552" stroke-width="6"/><rect x="-14" y="-4" width="28" height="8" fill="#fff" transform="translate(${px},${pz}) rotate(-45)"/>`;
      s += `<path d="M${hx},${hz - B.fence}V${hz}H${hx - B.fence}" ${line(8)}/><path d="M${hx},${hz - B.fence}A${B.fence},${B.fence} 0 0 0 ${hx - B.fence},${hz}" ${line(20, NAVY)}/><path d="M${hx},${hz - B.fence}A${B.fence},${B.fence} 0 0 0 ${hx - B.fence},${hz}" ${line(6, AMBER)}/>`;
      for (const [x, z] of [[hx - 14, hz - B.base + 14], [hx - B.base, hz - B.base], [hx - B.base + 14, hz - 14]]) s += box(x - 17, z - 17, x + 17, z + 17, 'fill="#fff"'); s += `<path d="M${hx - 20},${hz - 20}h30v20l-15,15l-15,-15z" fill="#fff"/>`; }
    { const [a, b, c, d] = PLOTS[3], w = SHORT.lanes * K.lane, x1 = K.x0 + K.run; s += `<g ${SHW}>${box(a, b, c, d, 'rx="8" fill="#8A4433"')}</g>` + box(a + 9, K.z0, c - 9, K.z0 + w, 'fill="#BE6148"'); for (let i = 0; i <= SHORT.lanes; i++) s += `<path d="M${a + 9},${K.z0 + i * K.lane}H${c - 9}" ${line(7)}/>`; for (const x of [K.x0, x1]) s += `<path d="M${x},${K.z0}V${K.z0 + w}" ${line(16)}/>`; s += `<path d="M${x1 + 26},${K.z0 - 14}V${K.z0 + w + 14}" stroke="${NAVY}" stroke-width="22"/><path d="M${x1 + 26},${K.z0 - 14}V${K.z0 + w + 14}" stroke="${AMBER}" stroke-width="6"/>`; }
    return s;
}
/** The whole map: the park's view, a little smaller so the beach fits, with new places in amber. h: draw.js's own tools. */
export function viewCourts(h) {
    const { W, H, L, K: P0, NAVY, AMBER, pill } = h, s1 = 0.212, M = h.proj(s1, 66 + 2640 * s1, 40 + 1960 * s1), P = (x, z) => M.p(x, z); let s = h.seaBg();
    s += M.g(h.townGround() + h.townPaving() + h.parkGround() + courtsGround(h) + h.townTrees());
    const out = [P(L.BERTH.x, L.BERTH.z + 150), P(420, 1900), P(150, 2700), [W - 190, 470]], rd = "M" + h.curve(out).map((p) => p.map((v) => Math.round(v * 10) / 10).join()).join("L"); s += `<path d="${rd}" stroke="#fff" stroke-opacity=".35" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${rd}" stroke="${AMBER}" stroke-width="4" stroke-dasharray="2 11" stroke-linecap="round" fill="none"/>`;
    s += M.g(h.townHarbor({}) + h.townBuildings({}) + h.townLamps() + h.parkLamps()) + h.finish();
    // the ways in: each lane, the walk behind the lobby, and up the park walk to the finish line
    s += h.steps([P(0, 40), P(230, 95), P(538, 95), P(538, -295), P(640, -295)]) + h.steps([P(538, -340), P(538, -907), P(1230, -907)]) + h.steps([P(-60, 60), P(-230, 95), P(-538, 95), P(-538, -295), P(-690, -295)]) + h.steps([P(-538, -340), P(-538, -907), P(40, -907), P(40, -2290), P(-190, -2290)]);
    const at = (x, z, t, o) => { const q = P(x, z); s += pill(q[0], q[1], t, o); }, NEW = { size: 27, bg: AMBER, fg: NAVY, pad: 13 }, OLD = { size: 21, bg: NAVY, dot: "#fff" };
    at(V.cx + 60, -190, "Sand volleyball", NEW); at(T.cx + 60, T.cz, "Tennis", NEW); at(-1345, -300, "Baseball", NEW); at(-900, -2360, "Track", NEW);
    at(P0.FIELD.cx, P0.FIELD.cz, "Soccer field", OLD); at(P0.COURT.cx, P0.COURT.cz, "Basketball court", OLD);
    at(-190, -350, "Main Lobby", OLD); at(0, 420, "Town Square", { size: 17, bg: "#fff", fg: NAVY }); at(-1080, 420, "Arcade", OLD); at(840, 420, "Wardrobe", OLD); at(-190, 1140, "Dock", OLD); at(150, -2440, "Lookout", { size: 17, bg: "#fff", fg: NAVY }); at(190, -1090, "Park gate", { size: 17, bg: "#fff", fg: NAVY });
    s += pill(W - 175, 470, "Ferry to My Path", { size: 19, bg: "#fff", fg: NAVY }) + h.titleCard(W - 520, 22, "Four more courts", "Around Harbor Park. Nothing already there moved.", { w: 490 });
    s += pill(W - 300, H - 150, "New in this plan", { size: 22, bg: AMBER, fg: NAVY }) + pill(W - 300, H - 98, "Already in the plan", { size: 22, bg: NAVY, dot: "#fff" }) + h.compass(W - 80, H - 76, 42);
    return s;
}
