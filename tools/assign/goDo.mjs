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
    if (await p.$(".dqnow") && !(await p.$(".dqpick.open"))) await p.click(".dqnow", opts);
    await p.click(".dnq >> nth=" + j, opts);
}
// Dec 22: Turn in and Still stuck? ask in the page (a browser dialog drops full screen). This answers yes to every ask,
// the way p.on("dialog", (d) => d.accept()) did. For a page or a whole context, before it opens do.html.
export function okAsk(p) {
    return p.addInitScript(() => { const go = () => { const b = document.querySelector(".dask .pbtn.go"); if (b && !b.dataset.ok) { b.dataset.ok = "1"; b.click(); } }; new MutationObserver(go).observe(document, { childList: true, subtree: true }); });
}
// Dec 22: do.html asks the hub server for work from another Chromebook (Dec 17). A suite without its own hub answers
// "nothing to copy" here, so it never calls the live one and doesn't stop at "Couldn't check your other Chromebooks."
export function quietHub(p) {
    return p.route(/cloudfunctions\.net/, (r) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ result: { st: /fix/.test(r.request().postData() || "") ? "wait" : "ok" } }) }));
}
