/* ==========================================
   Anchor Board — plans: what an account can use (pure; tests: tools/plans/plans.test.mjs). Dec 21, 2026.

   Eddie: "Is it possible to make the game feature like blooket or gimkit open to the public ... There can be a free version
   and then a paid version but it is separate from a full anchor board subscription", then "Start phase 1".

   The plan is one field on the account's early-access entry, access/{email}.plan, which only the site owner can write
   (firestore.rules). No field at all means the full Anchor Board, so every teacher let in before plans keeps everything.
     full    the whole site, every game (the owner, and every account with no plan)
     games   Games Free: the games side only, two games, 40 players, 10 question sets, reports to download but not kept
     plus    Games Plus: the games side with everything on
   Nothing is sold yet. The rules hold the line on which games a Free account can open and what it can save;
   the player limit and the extras below are held by the game page. Keep FREE_MODES the same as the rooms rule in
   database.rules.json, and the 10 sets the same as gamesDoc() in firestore.rules.
   Eddie, Dec 21: free games with "no saves at all". Live games on this side never save to Firestore (js/gameStore.js).
========================================== */
export const FREE_MODES = ["vault", "kraken"];
export const PLANS = {
    full: { k: "full", nm: "Anchor Board", cap: 0, results: 60, sets: 0 },
    plus: { k: "plus", nm: "Games Plus", cap: 0, results: 60, sets: 0 },
    games: { k: "games", nm: "Games Free", cap: 40, results: 0, sets: 10 },
};
/** The plan an access entry holds. entry: the document's data (or null); owner: the site owner. */
export function planOf(entry, owner) {
    if (owner) return PLANS.full;
    const k = entry && typeof entry.plan === "string" ? entry.plan : "";
    if (!k) return PLANS.full;
    return k === "plus" ? PLANS.plus : PLANS.games;   // a plan this page doesn't know is never the full site
}
/** What a plan can do: "mode:<key>", "bank" (standards bank problems, Bronze / Silver / Gold), "exit" (exit tickets), "results" (saved reports), "followup", "board" (the rest of Anchor Board). */
export function planCan(plan, what) {
    const k = plan && plan.k;
    if (what === "board") return k === "full";
    if (k === "full" || k === "plus") return true;
    return String(what).startsWith("mode:") && FREE_MODES.includes(String(what).slice(5));
}
/** A full account may look at the games side as another plan sees it (?as=games or ?as=plus). Nobody can move up. */
export function previewPlan(plan, as) { return plan && plan.k === "full" && (as === "games" || as === "plus") ? PLANS[as] : plan; }

/** The pages a games account may open. Anything else on the site sends it to the games home. */
export const GAMES_HOME = "gamehome.html";
const GAMES_PAGES = [GAMES_HOME, "gamehost.html", "peek.html", "play.html", "login.html", "auth-return.html", "privacy.html", "terms.html", "home.html", "demo.html"];
export function gamesPageOk(pathname) {
    const p = String(pathname || "").replace(/^\//, "");
    return /^(site|__)\//.test(p) || GAMES_PAGES.includes(p.split("/").pop());
}
