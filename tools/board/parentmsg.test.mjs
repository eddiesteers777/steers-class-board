// The weekly parent message on Week Review (js/publish.js parentMessage, parentMessageHtml). Run: node tools/board/parentmsg.test.mjs
// Eddie's sample (Nov 30): greeting, topic (bold when pasted), five day lines, homework, link, "Thank you," then the name.
import assert from "node:assert/strict";
import { register } from "node:module";
// publish.js signs with the teacher's name (js/teacherName.js), which reaches Firebase: stub those for this test.
const STUB = "data:text/javascript," + encodeURIComponent("export const db={}; export const waitForUser=async()=>null; export const doc=()=>({}); export const getDoc=async()=>({exists:()=>false}); export const getDocFromServer=getDoc; export const getDocsFromServer=async()=>({docs:[]}); export const collection=()=>({}); export const query=()=>({}); export const limit=()=>({}); export const setDoc=async()=>{}; export const serverTimestamp=()=>0; export const trail=()=>{};");
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, next) { if (/firebase\\.js$|\\/auth\\.js$|gstatic\\.com|signInTrail\\.js$/.test(s)) return { url: ${JSON.stringify(STUB)}, shortCircuit: true }; return next(s, c); }`));
const { parentMessage, parentMessageHtml } = await import("../../js/publish.js");
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };

const day = (agendaLine) => ({ agendaLine });
const week = { monday: "2026-11-30", classes: { "8th": { label: "8th Grade", weekLT: "I can tell if a relation is a function.", days: [
    day("Functions: Guided Notes"), day("Review Game"), day("Plug in and evaluate: Guided Notes"), day("Magma Math Screener"), day("Magma Math Screener (Homework Packet due)")] } } };
const plan = { classes: { "8th": { topic: "Unit 5: Functions", homework: "Homework Packet, Monday to Wednesday problems, due Friday" } } };
const LINK = "https://anchorboard.web.app/class.html?t=T&c=8th";
const msg = parentMessage(week, "8th", plan, LINK, "");

t("matches Eddie's sample line for line (name aside)", () => {
    const want = ["Hello 8th grade families,", "", "This week we are working on Functions.", "",
        "Mon 11/30: Functions: Guided Notes", "Tue 12/1: Review Game", "Wed 12/2: Plug in and evaluate: Guided Notes", "Thu 12/3: Magma Math Screener", "Fri 12/4: Magma Math Screener (Homework Packet due)", "",
        "Homework: Homework Packet, Monday to Wednesday problems, due Friday.", "", "This week's plan and every paper: " + LINK, "", "Thank you,"];
    assert.deepEqual(msg.split("\n").slice(0, want.length), want);
    assert.equal(msg.split("\n").length, want.length + 1, "the name on its own last line");
});
t("no separate test line; a quiz day still shows in the day list", () => {
    const w = JSON.parse(JSON.stringify(week)); w.classes["8th"].days[3] = day("Quiz: Functions");
    const m = parentMessage(w, "8th", plan, LINK, ""); assert.ok(!/^Quiz on/m.test(m)); assert.match(m, /^Thu 12\/3: Quiz: Functions$/m);
});
t("no topic: the week's learning target instead", () => assert.match(parentMessage(week, "8th", { classes: {} }, LINK, ""), /^This week: I can tell if a relation is a function\.$/m));
t("a homework line that ends in a period gets one period", () => {
    const p = { classes: { "8th": { topic: "Functions", homework: "Packet due Friday." } } }; assert.match(parentMessage(week, "8th", p, LINK, ""), /^Homework: Packet due Friday\.$/m);
});
t("pasted copy: topic bold, link clickable, lines kept", () => {
    const h = parentMessageHtml(msg);
    assert.match(h, /This week we are working on <b>Functions<\/b>\./);
    assert.ok(h.includes('<a href="' + LINK.replace(/&/g, "&amp;") + '">'));
    assert.equal(h.split("<br>").length, msg.split("\n").length);
});
t("pasted copy follows edits made in the box and escapes text", () => {
    const h = parentMessageHtml("This week we are working on Ratios & Rates.\nBring <pencils>");
    assert.match(h, /<b>Ratios &amp; Rates<\/b>\./); assert.match(h, /&lt;pencils&gt;/);
});
console.log("parentmsg.test: " + n + " checks passed");
