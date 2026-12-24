/* Anchor Board — this account's plan on the games side, with the owner's preview (?as=games, ?as=plus, ?as=full to stop).
   A preview lasts for the tab and only ever narrows a full account (js/plans.js previewPlan). Dec 21, 2026. */
import { myPlan } from "./access.js?v=3";
import { previewPlan, PLANS } from "./plans.js?v=1";
const KEY = "anchor-games-as";
export async function myAccountPlan(user) {
    let as = new URLSearchParams(location.search).get("as");
    try { if (as) sessionStorage.setItem(KEY, as); else as = sessionStorage.getItem(KEY) || ""; } catch { /* storage unavailable */ }
    // Can't tell (offline on a new device): show the smallest plan. The database decides what saves either way.
    return previewPlan((await myPlan(user)) || PLANS.games, as);
}
export const previewing = () => { try { return ["games", "plus"].includes(sessionStorage.getItem(KEY)); } catch { return false; } };
