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
