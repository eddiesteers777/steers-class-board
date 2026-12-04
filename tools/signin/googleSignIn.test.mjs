// Dec 4: "Google sign-in often needs a second try." Checks js/googleSignIn.js against a fake Google script:
// Chrome's early "popup_closed" no longer ends the wait, a token that comes after it still signs in, a token that
// comes after the page stopped waiting goes to onLateToken, and a second tap replaces the first request.
// Run: node tools/signin/googleSignIn.test.mjs
import assert from "node:assert/strict";

let client = null;
globalThis.document = { head: { appendChild() {} }, createElement: () => ({}) };
globalThis.window = { google: { accounts: { oauth2: { initTokenClient: (cfg) => (client = { cfg, asks: 0, requestAccessToken() { this.asks++; } }) } } } };

// Fake clock so the 2-minute wait runs instantly.
const timers = new Map(); let now = 0, nextId = 1;
globalThis.setTimeout = (fn, ms) => { const id = nextId++; timers.set(id, { fn, at: now + ms }); return id; };
globalThis.clearTimeout = (id) => timers.delete(id);
const advance = async (ms) => {
    now += ms;
    for (const [id, t] of [...timers]) if (t.at <= now) { timers.delete(id); t.fn(); }
    await new Promise((r) => setImmediate(r));
};

const G = await import("../../js/googleSignIn.js");
G.prewarmGoogleSignIn();
await new Promise((r) => setImmediate(r));
assert.ok(G.googleSignInReady(), "client ready");
const state = (p) => { let s = "waiting"; p.then((v) => (s = "ok:" + v), (e) => (s = "fail:" + e.code)); return () => s; };
let pass = 0; const ok = (m) => { pass++; console.log("ok  ", m); };

// 1. Early "closed", token 40 s later (the old code had given up at 15 s): signs in on the first try.
{
    let closed = 0;
    const s = state(G.requestGoogleAccessToken({ onClosed: () => closed++ }));
    client.cfg.error_callback({ type: "popup_closed" });
    client.cfg.error_callback({ type: "popup_closed" });
    await advance(40000);
    assert.equal(s(), "waiting"); assert.equal(closed, 1, "page told once");
    client.cfg.callback({ access_token: "T1" });
    await advance(0);
    assert.equal(s(), "ok:T1");
    ok("Chrome says closed early, Google answers 40 s later: first try signs in (page told once so the button can be tapped)");
}
// 2. No answer within the wait: says so (auth/timeout), then a late token still reaches onLateToken.
{
    const late = []; const stop = G.onLateToken((t) => late.push(t));
    const s = state(G.requestGoogleAccessToken());
    client.cfg.error_callback({ type: "popup_closed" });
    await advance(G.GOOGLE_WAIT_MS - 1); assert.equal(s(), "waiting");
    await advance(1); assert.equal(s(), "fail:auth/timeout");
    client.cfg.callback({ access_token: "T2" });
    assert.deepEqual(late, ["T2"]);
    stop(); client.cfg.callback({ access_token: "T3" }); assert.deepEqual(late, ["T2"], "stopped listening");
    ok("after the 2-minute wait it says so, and a token that comes later still finishes sign-in (onLateToken)");
}
// 3. A second tap replaces the first request; the token goes to the second.
{
    const a = state(G.requestGoogleAccessToken()); client.cfg.error_callback({ type: "popup_closed" });
    const b = state(G.requestGoogleAccessToken());
    await advance(0);
    assert.equal(a(), "fail:auth/cancelled-popup-request");
    client.cfg.callback({ access_token: "T4" }); await advance(0);
    assert.equal(b(), "ok:T4");
    ok("a second tap replaces the first (no stacked windows), and Google's answer goes to it");
}
// 4. Other errors still end the wait at once.
{
    const s = state(G.requestGoogleAccessToken());
    client.cfg.error_callback({ type: "popup_failed_to_open" }); await advance(0);
    assert.equal(s(), "fail:auth/popup-blocked");
    ok("a blocked window still fails straight away with its own message");
}
// 5. Google says "no" (error in the token response): fails, nothing late.
{
    const late = []; const stop = G.onLateToken((t) => late.push(t));
    const s = state(G.requestGoogleAccessToken());
    client.cfg.callback({ error: "access_denied" }); await advance(0);
    assert.equal(s(), "fail:auth/internal-error"); assert.deepEqual(late, []); stop();
    ok("a refused sign-in fails and nothing is passed on as a late answer");
}
console.log(`googleSignIn tests passed (${pass})`);
