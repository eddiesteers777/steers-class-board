/* ==========================================
   Anchor Board — "+ Another like this" on a quiz or test (Dec 9, Eddie).
   Adds one more question on the same standard as an existing one, with the same points and the same
   Bank / Fresh numbers choice. Pure rules here (no page, no database); js/assignPage.js draws the buttons.

   No repeats: while the test is still a draft, the bank problems for that standard are dealt out across its
   questions (every 2nd, 3rd… problem), so no student can get the same bank problem twice on one test. A question
   the teacher pinned to one problem keeps it, and that problem is left out of the others. Once a test has been
   handed out, the questions already on it are never changed (students' answers point at them); the new one gets
   the whole pool.
   Fresh numbers: the copy keeps the problem type, and its new key gives every student different numbers.
   Check: node tools/assign/like.test.mjs
========================================== */

const keyOf = (it) => (it && (it.id || "")) + "|" + (it && it.q) + "|" + (it && it.a);
/** A name with its number: "8.5 (2) Graph proportional…" when it starts with the standard (so a cut bank name still
    reads well and the page can show the whole standard), else "My category (2)". */
export function numbered(name, std, n) {
    let b = String(name || "").replace(/\s*\(\d+\)$/, "");
    if (std && b.startsWith(std + " (")) b = b.replace(/^(\S+) \(\d+\)/, "$1");
    if (std && (b === std || b.startsWith(std + " "))) return std + " (" + n + ")" + b.slice(std.length);
    return b + " (" + n + ")";
}

/** The questions on a draft that share this standard (same source), in order. */
export const siblingsOf = (skills, src) => (skills || []).map((sk, k) => ({ sk, k })).filter((x) => x.sk.src && x.sk.src === src);

/** How many questions this standard has on the draft. */
export const countFor = (skills, src) => siblingsOf(skills, src).length;

/**
 * One more question like skills[k]. Returns { skills, at } (a new array; the input is not changed) or null.
 * newKey: a unique key maker. handedOut: true once the test has a code (then existing questions stay as they are).
 */
export function addLike(skills, k, newKey, handedOut) {
    const src = skills[k]; if (!src) return null;
    const sibs = siblingsOf(skills, src.src || "\u0000" + k);
    const all = sibs.length ? sibs : [{ sk: src, k }];
    // the whole pool for this standard: every sibling's problems, once each
    const seen = new Set(), full = [];
    all.forEach(({ sk }) => (sk.pool || []).forEach((it) => { const id = keyOf(it); if (!seen.has(id)) { seen.add(id); full.push(it); } }));
    const copy = JSON.parse(JSON.stringify(src));
    copy.k = newKey(); copy.pin = -1;
    const n = all.length + 1;
    copy.name = numbered(src.name, src.std, n);
    const out = skills.map((sk) => sk);
    // insert right after the last question on this standard
    const at = Math.max(...all.map((x) => x.k)) + 1;
    out.splice(at, 0, copy);
    if (!handedOut) {
        // the first one gets "(1)" once there are two, so the list reads 8.5 (1), 8.5 (2)…
        const first = all[0].sk; if (all.length === 1) out[all[0].k] = Object.assign({}, first, { name: numbered(first.name, first.std, 1) });
        deal(out, src.src || null, copy.k, full);
    } else copy.pool = full.slice();
    return { skills: out, at };
}

/** Deal the standard's bank problems across its unpinned questions so none repeats; pinned problems are kept out. */
export function deal(skills, src, extraKey, full) {
    const group = skills.map((sk, k) => ({ sk, k })).filter((x) => (src && x.sk.src === src) || x.sk.k === extraKey);
    const pinned = new Set(group.filter((x) => x.sk.pin >= 0 && x.sk.pool && x.sk.pool[x.sk.pin]).map((x) => keyOf(x.sk.pool[x.sk.pin])));
    const left = full.filter((it) => !pinned.has(keyOf(it)));
    // a Fresh numbers question only uses its pool for a name typed in at the door: it keeps the whole pool and
    // doesn't take problems away from the bank questions
    group.filter((x) => !(x.sk.pin >= 0) && x.sk.mix === "fresh" && (x.sk.gen || []).length).forEach(({ sk, k }) => { skills[k] = Object.assign({}, sk, { pool: left.length ? left.slice() : full.slice() }); });
    const free = group.filter((x) => !(x.sk.pin >= 0) && !(x.sk.mix === "fresh" && (x.sk.gen || []).length));
    if (!free.length) return skills;
    // too few problems to give each question its own: everyone keeps the whole pool (repeats possible; the page says so)
    if (left.length < free.length) { free.forEach(({ sk, k }) => { skills[k] = Object.assign({}, sk, { pool: left.length ? left.slice() : full.slice() }); }); return skills; }
    free.forEach(({ sk, k }, j) => { skills[k] = Object.assign({}, sk, { pool: left.filter((_, i) => i % free.length === j) }); });
    return skills;
}

/** Deal again after a question on a draft changes Bank / Fresh numbers or its pin (a new array). */
export function redeal(skills, src) {
    if (!src || countFor(skills, src) < 2) return skills;
    const seen = new Set(), full = [];
    siblingsOf(skills, src).forEach(({ sk }) => (sk.pool || []).forEach((it) => { const id = keyOf(it); if (!seen.has(id)) { seen.add(id); full.push(it); } }));
    return deal(skills.slice(), src, null, full);
}

/** True when this standard's questions could hand a student the same bank problem twice (shown as a note). */
export function mayRepeat(skills, src) {
    const g = siblingsOf(skills, src).filter((x) => !(x.sk.pin >= 0) && !(x.sk.mix === "fresh" && (x.sk.gen || []).length));
    if (g.length < 2) return false;
    const seen = new Set();
    for (const { sk } of g) {
        const mine = new Set((sk.pool || []).map(keyOf));
        for (const id of mine) if (seen.has(id)) return true;
        mine.forEach((id) => seen.add(id));
    }
    return false;
}
