// Student view startup deadline. Run: node tools/peek/startup.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../../do.html", import.meta.url), "utf8");
const js = readFileSync(new URL("../../js/do.js", import.meta.url), "utf8");
const script = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/)[1];

function start(search) {
    let timer, delay, cleared = false, reloads = 0;
    const main = { replaceChildren: (card) => { main.card = card; } };
    const document = {
        createElement: (tag) => ({ tag, append(...children) { this.children = children; } }),
        getElementById: () => main,
    };
    const window = {}, location = { search, reload: () => { reloads++; } };
    runInNewContext(script, {
        window, location, document, URLSearchParams,
        setTimeout: (fn, ms) => { timer = fn; delay = ms; return 1; },
        clearTimeout: () => { cleared = true; },
    });
    return { window, main, get delay() { return delay; }, fire: () => { if (!cleared && timer) timer(); }, get reloads() { return reloads; } };
}

{
    const s = start("?c=123456&peek=1");
    assert.equal(s.delay, 10000);
    s.fire();
    assert.equal(s.window.peekStartup.expired, true);
    const [title, , retry] = s.main.card.children;
    assert.match(title.textContent, /Couldn't open Student view/);
    assert.equal(retry.textContent, "Try again");
    retry.onclick();
    assert.equal(s.reloads, 1, "retry restarts initialization");
}
{
    const s = start("?peek=1");
    s.window.peekStartup.ready();
    s.fire();
    assert.equal(s.main.card, undefined, "a completed preview is not replaced by a late timeout");
}
{
    const s = start("?c=123456");
    assert.equal(s.window.peekStartup, undefined, "ordinary student pages have no preview timeout");
    s.fire();
    assert.equal(s.main.card, undefined);
}
{
    const home = js.slice(js.indexOf("function homeCard()"), js.indexOf("    // Dec 10 audit #4")) + "return c; }";
    const element = (tag, cls, text) => ({ tag, text, children: [], append(...children) { this.children.push(...children); } });
    const context = {
        ST: { A: { type: "fix", title: "Test corrections", status: "open" }, res: null, rIn: true, meIn: true, me: { ni: 0 } },
        C: { TYPES: { fix: { label: "Corrections" } }, fixAhead: () => true },
        PK: { on: true }, mySkills: () => [], optsOf: () => ({}), card: () => element("section"), el: element,
        dueLine: () => null, heldLine: () => null, holdPage: (title, text) => ({ title, text }),
        wantFix: () => ({ st: "wait" }),
    };
    const preview = runInNewContext(home + "\nhomeCard();", context);
    assert.match(preview.title, /can't show these corrections/);
    assert.match(preview.text, /doesn't use a student's identity or results/);
    context.PK.on = false; context.ST.kIn = true;
    const student = runInNewContext(home + "\nhomeCard();", context);
    assert.equal(student.children[1].text, "Your corrections aren't ready yet.", "students retain their normal corrections status");
}
console.log("peek startup checks passed");
