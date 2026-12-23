// For the browser tests: from wherever the page is, through one of the main lobby's doors (Dec 23 2026). name: "Arcade", "My work", "My Path", "Wardrobe" or "My stats".
export const plain = (ctx) => ctx.addInitScript(() => { try { localStorage.setItem("anchor-lobby-plain", "1"); localStorage.setItem("anchor-3d", "off"); } catch (e) { /* ok */ } });   // the lobby's simple view: no 3D to wait for, and the characters as drawings
export async function answer(page) { for (let i = 0; i < 6 && (await page.locator(".lb[data-mode=ask] .lb-ask button:not(:disabled)").count()); i++) { await page.locator(".lb-ask button:not(:disabled)").first().click(); await page.waitForTimeout(120); if (await page.locator(".lb-ask button.yes").count()) break; } await page.waitForSelector(".lb:not([data-mode=ask])"); }
export async function door(page, name) {
    await page.waitForSelector(".lb, .hb-lobbyback"); if (!(await page.locator(".lb").count())) await page.locator(".hb-lobbyback").click(); await page.waitForSelector(".lb.ready"); await answer(page);
    await page.locator(".lb-door", { hasText: name === "My stats" ? "My work" : name }).first().click(); await page.waitForSelector(".lb", { state: "detached" }); if (name === "My stats") await page.locator(".hb-view", { hasText: "My stats" }).click();
}
