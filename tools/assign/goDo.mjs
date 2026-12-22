// Dec 11: a quiz or test opened from a link asks the student to type its code, so the e2e suites open do.html and
// type the code, the way a student does in class.
export async function goDo(p, base, code) {
    await p.goto(base + "/do.html?emu");
    await p.waitForSelector("input.pcode", { timeout: 30000 });
    await p.fill("input.pcode", String(code));
    await p.press("input.pcode", "Enter");
}
// Dec 15 (Eddie picked C): a test's question numbers sit in a grid behind "Question N of M"; this opens it, then taps
// number j (0-based) the way a student does.
export async function pickQ(p, j, opts) {
    // Dec 22: Save on the last question goes to the review page, whose tiles go to a question too. And the page may be checking
    // her other Chromebooks for a moment just as the test opens, so this looks again until the number grid is open.
    for (let n = 0; n < 20; n++) {
        if (await p.$(".drvq")) { await p.click(".drvq >> nth=" + j, opts); await p.waitForSelector(".dqnow", opts); return; }
        if (await p.$(".dqpick.open") || (n > 8 && !(await p.$(".dqnow")) && await p.$(".dnq"))) break;
        if (await p.$(".dqnow")) await p.click(".dqnow", { timeout: 2000 }).catch(() => {});
        await p.waitForTimeout(150);
    }
    await p.click(".dnq >> nth=" + j, opts);
}
// Dec 22: Turn in and Still stuck? ask in the page (a browser dialog drops full screen). This answers yes to every ask,
// the way p.on("dialog", (d) => d.accept()) did. For a page or a whole context, before it opens do.html.
// Dec 22 (phase 3): Turn in opens the review page first; when Turn in was tapped, this taps "Turn it in" there too. (Save on
// the last question opens the same page: nothing is turned in until the suite taps Turn in, which is on that page as well.)
export function okAsk(p) {
    return p.addInitScript(() => {
        let turn = false; document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest(".dturn .dfturn")) turn = true; }, true);
        const tap = (b) => { if (b && !b.dataset.ok) { b.dataset.ok = "1"; b.click(); return true; } return false; };
        const go = () => { if (tap(document.querySelector(".dask .pbtn.go"))) return; const r = turn && document.querySelector(".drvgo"); if (r) { turn = false; tap(r); } };
        new MutationObserver(go).observe(document, { childList: true, subtree: true });
    });
}
// Dec 22: do.html asks the hub server for work from another Chromebook (Dec 17). A suite without its own hub answers
// "nothing to copy" here, so it never calls the live one and doesn't stop at "Couldn't check your other Chromebooks."
export function quietHub(p) {
    return p.route(/cloudfunctions\.net/, (r) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ result: { st: /fix/.test(r.request().postData() || "") ? "wait" : "ok" } }) }));
}
