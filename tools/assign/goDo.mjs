// Dec 11: a quiz or test opened from a link asks the student to type its code, so the e2e suites open do.html and
// type the code, the way a student does in class.
export async function goDo(p, base, code) {
    await p.goto(base + "/do.html?emu");
    await p.waitForSelector("input.pcode", { timeout: 30000 });
    await p.fill("input.pcode", String(code));
    await p.press("input.pcode", "Enter");
}
