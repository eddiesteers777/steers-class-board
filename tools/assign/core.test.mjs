// Assignments rules check: node tools/assign/core.test.mjs (no browser, no network). Uses made-up problems only.
import { templatesFor } from "../../js/fresh.js";
import * as C from "../../js/assignCore.js";
import assert from "node:assert/strict";
const pool = [{q:"1+1",a:"2"},{q:"2+2",a:"4"},{q:"3+3",a:"6"},{q:"{1/2}+{1/4}",a:"{3/4}",also:["0.75"]}].map(C.cleanItem);
const mc = [{q:"Pick",a:"B",choices:["A","B","C"]}].map(C.cleanItem);
const def = { id:"x1", title:"T", type:"practice", code:"123456", opts:{need:2,tries:2}, skills:[{k:"s0",name:"Add",std:"7.1",pool},{k:"s1",name:"MC",std:"7.2",pool:mc,need:1}] };
assert.equal(C.isRight(pool[3], "3/4"), true); assert.equal(C.isRight(pool[3], "0.75"), true); assert.equal(C.isRight(pool[3], "1/2"), false);
assert.equal(C.isRight(mc[0], "B"), true); assert.equal(C.triesFor(mc[0], def.opts), 1);
// student flow
const seed = C.seedOf("123456","1st","#0"); let log=[];
let st = C.skillState(def.skills[0],0,log,def.opts); let i = C.nextProblem(def.skills[0], st, seed);
const ex = C.exampleFor(def.skills[0], seed); assert.notEqual(ex, i);
log.push({k:0,i,y:"999",o:0,t:5}); st=C.skillState(def.skills[0],0,log,def.opts); assert.ok(st.cur, "still open after 1 miss");
log.push({k:0,i,y:"998",o:0,t:5}); st=C.skillState(def.skills[0],0,log,def.opts); assert.equal(st.cur,null); 
const i2=C.nextProblem(def.skills[0], st, seed); assert.notEqual(i2,i);
log.push({k:0,i:i2,y:pool[i2].a,o:1,t:5}); 
const i3=C.nextProblem(def.skills[0], C.skillState(def.skills[0],0,log,def.opts), seed); log.push({k:0,i:i3,y:"",o:3});
const i4=C.nextProblem(def.skills[0], C.skillState(def.skills[0],0,log,def.opts), seed); log.push({k:0,i:i4,y:pool[i4].a,o:1});
st=C.skillState(def.skills[0],0,log,def.opts); assert.equal(st.right,2); assert.equal(st.mastered,true);
// forged o=1 does not count on teacher check
const forged=[{k:1,i:0,y:"A",o:1}];
const sc = C.practiceScore(def.skills, log.concat(forged), def.opts, C.keyCheck(def)); assert.equal(sc.parts[1].right,0); assert.equal(sc.grade, 0.5);
const rows = C.scoreRows(def, C.joinEntries([{id:"u1",data:{per:"1st",ni:0,lg:log.concat(forged)}},{id:"u2",data:{per:"1st",ni:0,lg:[{k:1,i:0,y:"B",o:1,at:9}]}}], {"1st":["Ava R.","Ben S."]}));
assert.equal(rows.length,1); assert.equal(rows[0].devices,2); assert.equal(rows[0].grade,1); assert.equal(rows[0].nm,"Ava R.");
const P = C.toProgress(def,"1st",rows,["Ava Rodriguez"]); assert.equal(P.imp.rows[0].s,"Ava Rodriguez"); assert.equal(P.imp.rows[0].v[0],1); assert.ok(P.det.st[0].lg.length>=4); console.log(P.det.st[0].lg, P.det.qs.length);
// test
const tdef={id:"t1",title:"Quiz",type:"test",code:"222222",opts:{},skills:[{k:"a",name:"A",pool,w:2},{k:"b",name:"B",pool:mc,w:1}]};
const tseed=C.seedOf("222222","1st","#1"); const items=C.testItems(tdef.skills,tseed);
const trows=C.scoreRows(tdef, C.joinEntries([{id:"u3",data:{per:"1st",ni:1,done:true,ans:{0:{i:items[0],y:"nope"},1:{i:0,y:"B"}}}}],{"1st":["Ava R.","Ben S."]}));
assert.equal(Math.round(trows[0].grade*1000),333); assert.equal(trows[0].complete,1);
const who=C.missedByStudent(tdef,trows); assert.deepEqual(who["1st|#1"].q,[0]);
const fdef={id:"f1",title:"Quiz fix",type:"fix",code:"333333",opts:{back:0.5},skills:tdef.skills,fix:{who}};
const frows=C.scoreRows(fdef,C.joinEntries([{id:"u3",data:{per:"1st",ni:1,lg:[{k:0,i:items[0],y:pool[items[0]].a,o:1}]}}],{"1st":["Ava R.","Ben S."]}));
console.log(frows[0].before, frows[0].after); assert.ok(Math.abs(frows[0].after-(1/3+0.5*2/3))<1e-3);
console.log(C.estimateMins(def), C.tableCsv(C.gradeTable([{def,rows},{def:tdef,rows:trows}],["Ava R.","Ben S."])));
const pub=C.publicDoc(tdef,{"1st":["Ava R."]},"uid"); assert.equal(pub.skills[0].pool[0].a, undefined);
const pub2=C.publicDoc(Object.assign({},def,{opts:{pass:"Lion"}}),{},"uid"); assert.ok(C.passOk(pub2,"123456","lion ")); assert.ok(!C.passOk(pub2,"123456","tiger"));

// Dec 4: fresh numbers. A practice skill with templates: new numbers every time, each student their own.
{
    const gen = ["7.4.g03", "7.4.g06", "7.4.g10"];
    const fdef = { id: "fr1", title: "Fresh", type: "practice", code: "444444", opts: { need: 3, tries: 2 }, skills: [{ k: "sF", name: "7.4", std: "7.4", pool, gen, mix: "fresh" }, { k: "sM", name: "Mix", std: "7.4", pool, gen, mix: "mix" }] };
    const sA = C.seedOf("444444", "1st", "#0"), sB = C.seedOf("444444", "1st", "#1");
    let lg = [], st = C.skillState(fdef.skills[0], 0, lg, fdef.opts), i1 = C.nextProblem(fdef.skills[0], st, sA);
    assert.ok(C.isFresh(i1), "fresh only serves a fresh problem");
    const it1 = C.itemAt(fdef.skills[0], i1); assert.ok(it1 && it1.q && it1.ch.length === 4 && it1.ch.includes(it1.a), "the fresh problem builds");
    assert.deepEqual(C.itemAt(fdef.skills[0], i1), it1, "the same index builds the same problem");
    const iB = C.nextProblem(fdef.skills[0], C.skillState(fdef.skills[0], 0, [], fdef.opts), sB); assert.notEqual(iB, i1, "a second student starts somewhere else");
    lg.push({ k: 0, i: i1, y: "nope", o: 0 }, { k: 0, i: i1, y: "nope2", o: 0 });   // MC: one try, so this run ended after the first
    st = C.skillState(fdef.skills[0], 0, lg, fdef.opts); assert.equal(st.cur, null);
    const i2 = C.nextProblem(fdef.skills[0], st, sA); assert.equal(i2, i1 + 1, "next fresh problem is a new one");
    lg.push({ k: 0, i: i2, y: C.itemAt(fdef.skills[0], i2).a, o: 1 });
    // mixed: bank, fresh, bank, fresh …
    let ml = [], kinds = [];
    for (let j = 0; j < 6; j++) { const s2 = C.skillState(fdef.skills[1], 1, ml, fdef.opts), i = C.nextProblem(fdef.skills[1], s2, sA); kinds.push(C.isFresh(i) ? "F" : "B"); ml.push({ k: 1, i, y: "", o: 3 }); }
    assert.equal(kinds.join(""), "BFBFBF", "mixed takes turns: " + kinds.join(""));
    // after the bank runs out, fresh carries on
    let bl = []; for (let j = 0; j < 12; j++) { const s2 = C.skillState(fdef.skills[1], 1, bl, fdef.opts), i = C.nextProblem(fdef.skills[1], s2, sA); bl.push({ k: 1, i, y: "", o: 3 }); }
    assert.ok(bl.slice(-4).every((x) => C.isFresh(x.i)), "fresh numbers carry on after the bank's 4 problems");
    // the teacher's page checks fresh answers with its own rebuild; a forged "right" doesn't count
    const sc = C.practiceScore(fdef.skills, lg.concat([{ k: 0, i: i2 + 1, y: "made up", o: 1 }]), fdef.opts, C.keyCheck(fdef));
    assert.equal(sc.parts[0].right, 1, "one real right answer, the forged one not counted");
    const rows = C.scoreRows(fdef, C.joinEntries([{ id: "u9", data: { per: "1st", ni: 0, lg } }], { "1st": ["Ava R."] }));
    const P = C.toProgress(fdef, "1st", rows, ["Ava R."]); assert.equal(P.det.qs.length, 2); assert.equal(P.det.qs[0].q, it1.q, "Student Progress gets the fresh problem's own text");
    // what students can read: templates for practice; a bank-only skill or a test sends none
    const pub = C.publicDoc(fdef, { "1st": ["Ava R."] }, "uid"); assert.deepEqual(pub.skills[0].gen, gen); assert.equal(pub.skills[0].mix, "fresh");
    const tpub = C.publicDoc(Object.assign({}, fdef, { type: "test" }), {}, "uid"); assert.deepEqual(tpub.skills[0].gen, []);
    const bpub = C.publicDoc(Object.assign({}, fdef, { skills: [Object.assign({}, fdef.skills[0], { mix: "bank" })] }), {}, "uid"); assert.deepEqual(bpub.skills[0].gen, []);
    assert.equal(C.keyCheck(Object.assign({}, fdef, { type: "test" }))(0, i1, it1.a), false, "a test never accepts a fresh index");
    // fresh only with an empty pool: the example is one kept back
    const ex = C.exampleFor({ k: "e", pool: [], gen, mix: "fresh" }, sA); assert.ok(C.isFresh(ex) && C.itemAt({ k: "e", pool: [], gen }, ex));
    // Dec 4 Phase 1b: the five new standards serve fresh problems too, each from its own standard, and a tapped wrong choice is wrong
    for (const std of ["7.5", "7.9", "8.11", "Alg I.11", "Alg I.13"]) {
        const g = templatesFor(std).map((t) => t.id); assert.equal(g.length, 6, std + " has 6 problem types");
        const sk = { k: "s" + std, name: std, std, pool: [], gen: g, mix: "fresh" }, ix = C.nextProblem(sk, C.skillState(sk, 0, [], fdef.opts), sA), it = C.itemAt(sk, ix);
        assert.ok(C.isFresh(ix) && it && it.std === std && it.ch.length === 4, std + " serves a fresh problem");
        assert.ok(C.isRight(it, it.a) && it.ch.filter((c) => c !== it.a).every((c) => !C.isRight(it, c)), std + ": only the right choice checks");
    }
    // Dec 4 Phase 2: fresh numbers in quizzes and tests. Built on the teacher's page; only questions reach a device.
    {
        const g75 = templatesFor("7.5").map((t) => t.id), bankPool = templatesFor("7.4").slice(0, 3).map((t, j) => C.cleanItem({ q: "Bank Q" + j, a: String(j + 1), ch: ["1", "2", "3", "4"] }));
        const tdef = { id: "tf1", title: "Fresh test", type: "test", code: "555555", opts: { shuffle: false }, status: "open",
            skills: [{ k: "b1", name: "Bank", std: "7.4", pool: bankPool, gen: templatesFor("7.4").map((t) => t.id), mix: "bank", w: 1, pin: -1 },
                     { k: "f1", name: "7.5", std: "7.5", pool: bankPool, gen: g75, mix: "fresh", w: 2, pin: -1 }] };
        const names = { "1st": ["Ava R.", "Ben S."], "2nd": ["Cy T."] };
        assert.ok(!C.testFreshOn(tdef.skills[0]) && C.testFreshOn(tdef.skills[1]), "the bank is the default; fresh only when chosen");
        const pub = C.publicDoc(tdef, names, "uid");
        assert.ok(pub.fq && pub.fq["1st|0"] && pub.fq["1st|1"] && pub.fq["2nd|0"], "every rostered student has their fresh questions");
        assert.equal(pub.fq["1st|0"][0], undefined, "a bank question is not in fq");
        const fa = pub.fq["1st|0"][1], fb = pub.fq["1st|1"][1];
        assert.ok(fa.q && fa.ch.length === 4 && fa.a === undefined && fa.st === undefined && fa.al === undefined, "a fresh question carries no answer or steps");
        assert.ok(!JSON.stringify(pub).includes('"a":'), "no answer anywhere in what students read");
        assert.deepEqual(pub.skills[1].gen, [], "the templates are not sent with a test");
        assert.notEqual(fa.q, fb.q, "two students get different numbers");
        const ia = C.itemAt(tdef.skills[1], fa.i), ib = C.itemAt(tdef.skills[1], fb.i);
        assert.equal(ia.t, ib.t, "the same problem type for everyone on a question");
        assert.equal(ia.q, fa.q, "the teacher's page rebuilds exactly what the student saw");
        tdef.skills[1].ft = 2; assert.equal(C.itemAt(tdef.skills[1], C.testFreshIndex("555555", "1st", 0, tdef.skills[1])).t, g75[2], "the teacher can pick the type"); delete tdef.skills[1].ft;
        // the student's device
        const view = C.testView(pub, "1st", 0, C.seedOf("555555", "1st", "#0"));
        assert.equal(view[1].i, fa.i); assert.equal(view[1].it.q, fa.q); assert.ok(view[0].i >= 0 && view[0].i < 3 && view[0].it.q.startsWith("Bank"), "the bank question comes from the pool");
        const typed = C.testView(pub, "1st", -1, C.seedOf("555555", "1st", "zed")); assert.ok(typed[1].i < C.FRESH, "a typed-in name gets the bank's question");
        // scoring on the teacher's page
        const ent = (id, ni, ans) => ({ id, data: { per: "1st", ni, ans, done: true, at: 1 } });
        const right0 = C.itemAt(tdef.skills[0], view[0].i).a, wrongA = ia.ch.find((c) => c !== ia.a);
        const forgedI = fa.i + tdef.skills[1].gen.length, forged = C.itemAt(tdef.skills[1], forgedI);
        const rows = C.joinEntries([ent("u1", 0, { 0: { i: view[0].i, y: right0 }, 1: { i: fa.i, y: ia.a } }), ent("u2", 1, { 0: { i: 0, y: "9" }, 1: { i: forgedI, y: forged.a } })], names);
        const sc = C.scoreRows(tdef, rows), ava = sc.find((r) => r.ni === 0), ben = sc.find((r) => r.ni === 1);
        assert.equal(ava.points, 3, "Ava: both right (1 + 2 points)"); assert.ok(ava.parts[1].ok);
        assert.equal(ben.parts[1].ok, false, "a forged problem number scores zero, even with that problem's right answer");
        assert.equal(C.shownFor(tdef, ben)[1], fb.i, "the teacher sees the problem built for Ben, not the one his device sent");
        assert.equal(C.keyCheck(tdef)(1, fa.i, ia.a), false, "the plain key check still never accepts a fresh index on a test");
        // corrections bring back the exact fresh problem
        const who = C.missedByStudent(tdef, sc); assert.deepEqual(who[ben.key].q, [0, 1]); assert.equal(who[ben.key].i[1], fb.i, "corrections keep Ben's own problem");
        const fdef = { id: "fx", type: "fix", code: "666666", opts: {}, skills: JSON.parse(JSON.stringify(tdef.skills)), fix: { who, test: "tf1" } };
        const fpub = C.publicDoc(fdef, names, "uid"); assert.ok(fpub.skills[1].gen.length === g75.length, "corrections can rebuild the problem (they carry the key, like now)");
        const fsk = Object.assign({}, fpub.skills[1], { kid: 1, need: 1, pin: who[ben.key].i[1] });
        assert.equal(C.nextProblem(fsk, C.skillState(fsk, 1, [], {}), "x"), fb.i, "the student's device serves the same problem in corrections");
        const fe = (lg) => C.scoreRows(fdef, C.joinEntries([{ id: "u2", data: { per: "1st", ni: 1, lg, at: 1 } }], names))[0];
        assert.equal(fe([{ k: 1, i: fb.i, y: ib.a, o: 1, t: 5 }]).fixed, 1, "fixing the exact problem counts");
        assert.equal(fe([{ k: 1, i: forgedI, y: forged.a, o: 1, t: 5 }]).fixed, 0, "a different fresh problem doesn't count in corrections");
        // a test with only bank questions is unchanged: no fq
        assert.equal(C.publicDoc(Object.assign({}, tdef, { skills: [tdef.skills[0]] }), names, "uid").fq, null);
        void wrongA;
    }
    console.log("ok fresh numbers in assignments");
}

// Dec 5: the DeltaMath + Magma spec (assignments-build-spec-2026-12-04), its worked examples
{
    const P = (n) => Array.from({ length: n }, (_, j) => C.cleanItem({ q: "q" + j, a: String(j + 10) }));
    const right = (k, i, at) => ({ k, i, y: String(i + 10), o: 1, t: 5, at }), miss = (k, i, at) => ({ k, i, y: "x", o: 0, t: 5, at });
    // 1.3: skill grade = high score / Required; assignment = average: (33% + 0%) / 2 rounds to 17%
    const two = [{ k: "a", pool: P(6), need: 3 }, { k: "b", pool: P(6), need: 3 }];
    assert.equal(C.pct(C.practiceScore(two, [right(0, 0)], { need: 3 }).grade), "17%", "(33 + 0) / 2 = 17%");
    assert.equal(C.pct(C.practiceScore(two, [right(0, 0), right(0, 1), right(0, 2)], { need: 3 }).grade), "50%", "(100 + 0) / 2 = 50%");
    assert.equal(C.pct(C.practiceScore(two, [right(0, 0), right(0, 1), right(0, 2), right(1, 0)], { need: 3 }).grade), "67%", "(100 + 33) / 2 = 67%");
    // 1.3: Max Problems — Required 3, Max 10, high score 2 after 10 problems: complete 100%, grade 67%
    const lg10 = []; for (let j = 0; j < 10; j++) lg10.push(j < 2 ? right(0, j) : { k: 0, i: j % 6, y: "x", o: 0, t: 1 }, ...(j < 2 ? [] : [{ k: 0, i: j % 6, y: "x", o: 0, t: 1 }]));
    const cap = C.practiceScore([two[0]], lg10, { need: 3, cap: 10, tries: 2 });
    assert.equal(cap.parts[0].served, 10); assert.equal(C.pct(cap.grade), "67%", "max problems: grade stays 2/3"); assert.equal(cap.complete, 1, "max problems: complete jumps to 100%");
    // complete follows the high score otherwise (grade and complete differ only by lateness or the cap)
    assert.equal(C.practiceScore([two[0]], [right(0, 0), miss(0, 1), miss(0, 1)], { need: 3 }).complete, 1 / 3);
    // the default Required is 4 for new drafts (Eddie's DeltaMath account)
    assert.equal(C.DEFAULTS.need, 4); assert.equal(C.DEFAULTS.penalty, 0);
    // penalty: the score drops on a miss, the grade (high score) never does. 0.5 off, Required 4: R R W R → score 2.5, high 2.5
    const pen = C.skillState({ k: "p", pool: P(6), need: 4 }, 0, [right(0, 0), right(0, 1), miss(0, 2), miss(0, 2), right(0, 3)], { penalty: 0.5, tries: 2 });
    assert.equal(pen.score, 2.5); assert.equal(pen.high, 2.5); assert.equal(pen.grade, 2.5 / 4);
    const pen2 = C.skillState({ k: "p", pool: P(6), need: 4 }, 0, [right(0, 0), right(0, 1), miss(0, 2), miss(0, 2)], { penalty: 0.5, tries: 2 });
    assert.equal(pen2.score, 1.5); assert.equal(pen2.grade, 0.5, "a miss never lowers the grade");
    assert.equal(C.skillState({ k: "p", pool: P(6), need: 4 }, 0, [miss(0, 0), miss(0, 0), right(0, 1)], { penalty: 5, tries: 2 }).score, 1, "never below 0");
    assert.equal(C.skillState({ k: "p", pool: P(6), need: 4 }, 0, [{ k: 0, i: 0, y: "", o: 3 }, right(0, 1)], { penalty: 1 }).score, 1, "Still stuck? costs nothing");
    assert.equal(C.penaltyOf({ penalty: "back" }), 0, "Back to Zero is not offered");
    // late dates (1.2, 3.2): test grade 80% with every answer in the 90% late window → 72%, complete 100%
    const due = Date.UTC(2026, 11, 5, 14), day = 864e5;
    const tsk = P(10).map((it, j) => ({ k: "t" + j, name: "Q", pool: [it], pin: 0, w: 10 }));
    const tdef = { id: "late", type: "test", code: "777777", opts: {}, due, late: [{ at: due + day, pct: 90 }], skills: tsk };
    const ans = Object.fromEntries(tsk.map((_, j) => [j, { i: 0, y: j < 8 ? String(j + 10) : "no", at: due + 3600e3 }]));
    const lr = C.scoreRows(tdef, C.joinEntries([{ id: "u", data: { per: "1st", ni: 0, ans, done: true } }], { "1st": ["Ava R."] }))[0];
    assert.equal(C.pct(lr.grade), "72%", "80% × 90% = 72%"); assert.equal(lr.complete, 1);
    const onTime = Object.fromEntries(Object.entries(ans).map(([k, a]) => [k, Object.assign({}, a, { at: due - 60e3 })]));
    assert.equal(C.pct(C.scoreRows(tdef, C.joinEntries([{ id: "u", data: { per: "1st", ni: 0, ans: onTime, done: true } }], { "1st": ["Ava R."] }))[0].grade), "80%");
    const tooLate = Object.fromEntries(Object.entries(ans).map(([k, a]) => [k, Object.assign({}, a, { at: due + 2 * day })]));
    assert.equal(C.scoreRows(tdef, C.joinEntries([{ id: "u", data: { per: "1st", ni: 0, ans: tooLate, done: true } }], { "1st": ["Ava R."] }))[0].grade, 0, "after the last late date it doesn't count");
    // practice: each rise in the high score earns the credit of when it happened; complete still reaches 100%
    const pdef = { type: "practice", opts: { need: 2 }, due, late: [{ at: due + day, pct: 50 }] };
    const two2 = [{ k: "a", pool: P(6), need: 2 }];
    const pc = C.practiceScore(two2, [right(0, 0, due - 1), right(0, 1, due + 60e3)], { need: 2 }, null, C.creditOf(pdef));
    assert.equal(pc.grade, 0.75, "1 on time + 1 at 50% of 2"); assert.equal(pc.complete, 1);
    assert.equal(C.practiceScore(two2, [right(0, 0, due + 2 * day), right(0, 1, due + 2 * day)], { need: 2 }, null, C.creditOf(pdef)).grade, 0);
    assert.equal(C.creditOf({ due })(due + 9 * day), 1, "no late dates: late work counts in full (unchanged)");
    assert.deepEqual(C.lateTiers({ due, late: [{ at: due + day, pct: "" }, { at: due - 5, pct: 50 }] }), [], "blank % and dates before due are ignored");
    assert.equal(C.cutoffOf(Object.assign({}, tdef, { late: [{ at: due + day, pct: 90 }, { at: due + 3 * day, pct: 50 }] })), due + 3 * day);
    const lpub = C.publicDoc(Object.assign({}, tdef, { opts: { lock: true } }), {}, "uid");
    assert.equal(lpub.due, due + day, "with lock, answers stop at the last late date"); assert.equal(lpub.due0, due);
    // manual points (1.4): the teacher's points replace the question's, never more than its Points (the 20/10 INFERENCE)
    const ov = Object.assign({}, tdef, { late: [], ov: { "1st|#0": { 8: 5, 9: 20 } } });
    const or = C.scoreRows(ov, C.joinEntries([{ id: "u", data: { per: "1st", ni: 0, ans: onTime, done: true } }], { "1st": ["Ava R."] }))[0];
    assert.equal(or.points, 95, "80 + 5 + 10 (20 capped at 10)"); assert.equal(C.pct(or.grade), "95%");
    // test corrections (1.6): New Test = Test + Correction × (100 − Test) × Credit Back, the five rows in the spec
    for (const [t, c, want] of [[60, 17, 63], [60, 67, 73], [50, 79, 70], [70, 100, 85], [30, 100, 65]]) assert.equal(Math.round(C.newTestGrade(t / 100, c / 100, 0.5) * 100), want, "Test " + t + ", Correction " + c + " → " + want);
    assert.equal(Math.round(C.newTestGrade(0.6, 1, 0.5) * 100), 80, "tooltip: 60 to 80 at 50%");
    // Correction Required 4: the exact missed problem first, then others; grade = share of Required reached
    const fd = { id: "fx4", type: "fix", code: "888888", opts: { fixNeed: 4, back: 0.5 }, skills: [{ k: "q", name: "Q1", pool: P(6), w: 10 }, { k: "r", name: "Q2", pool: P(6), w: 10 }],
        fix: { who: { "1st|#0": { q: [0], i: [3], g: 0.5, of: 20 } } } };
    const fsk = Object.assign({}, fd.skills[0], { need: 4, pin: 3 });
    assert.equal(C.nextProblem(fsk, C.skillState(fsk, 0, [], {}), "s"), 3, "first the problem they missed");
    const after1 = C.nextProblem(fsk, C.skillState(fsk, 0, [right(0, 3)], {}), "s"); assert.notEqual(after1, 3, "then a different one");
    const fr = C.scoreRows(fd, C.joinEntries([{ id: "u", data: { per: "1st", ni: 0, lg: [right(0, 3), right(0, after1)] } }], { "1st": ["Ava R."] }))[0];
    assert.equal(fr.grade, 0.5, "2 of 4"); assert.equal(fr.after, 0.5 + 0.5 * 0.5 * 0.5, "50% + 50% × 50% × 50%");
    assert.equal(C.publicDoc(fd, {}, "uid").opts.fixNeed, 4);
    const old = C.nextProblem(Object.assign({}, fsk, { need: 1 }), C.skillState(Object.assign({}, fsk, { need: 1 }), 0, [miss(0, 3), miss(0, 3)], {}), "s");
    assert.equal(old, 3, "corrections made before (Required 1) keep serving the exact problem");
    assert.equal(C.fixNeed({ opts: {} }), 1);
    // Results shown: at test completion, or a time after due; "none" keeps the Release buttons
    const rd = { opts: { shown: "done" }, due };
    assert.equal(C.releaseDue(rd, { done: true }), true); assert.equal(C.releaseDue(rd, { done: false }), false);
    assert.equal(C.releaseDue({ opts: { shown: "2h" }, due }, { done: true }, due + 3600e3), false); assert.equal(C.releaseDue({ opts: { shown: "2h" }, due }, {}, due + 2 * 3600e3), true);
    assert.equal(C.releaseDue({ opts: {} }, { done: true }), false, "old tests: the teacher releases");
    assert.equal(C.nextRelease({ opts: { shown: "1d" }, due }, due), due + day);
    assert.ok(!C.SHOWN.some((x) => /each question/i.test(x.label)), "After each question is not offered");
    const res = C.resultDoc(Object.assign({}, ov, { opts: { sol: "wrong" } }), or); assert.equal(res.q[0].a, "", "on incorrect only: no answer for a right one"); assert.equal(res.q[8].a, "18");
    assert.equal(C.resultDoc(ov, or, "score").q, undefined, "Release scores sends no questions (unchanged)");
    // heatmap: green first try, orange after misses, red not yet, grey not tried; % per column; ace at 100%
    const hdef = { id: "h", type: "practice", code: "999999", opts: { need: 1, tries: 2 }, skills: [{ k: "a", name: "A", pool: P(6) }, { k: "b", name: "B", pool: P(6) }] };
    const hr = C.scoreRows(hdef, C.joinEntries([{ id: "u1", data: { per: "1st", ni: 0, lg: [right(0, 0), miss(1, 0), right(1, 0)] } }, { id: "u2", data: { per: "1st", ni: 1, lg: [right(0, 1), miss(1, 1)] } }], { "1st": ["Ava R.", "Ben S.", "Cy T."] }));
    const hm = C.heatmap(hdef, hr, { "1st": ["Ava R.", "Ben S.", "Cy T."] });
    assert.deepEqual(hm.rows.map((r) => r.cells.map((c) => c.c).join("")), ["go", "gr", "ee"]);
    assert.equal(hm.rows[0].cells[1].n, 1, "orange shows the misses"); assert.equal(hm.cols[0].pct, 1); assert.equal(hm.cols[0].ace, true); assert.equal(hm.cols[1].pct, 0.5);
    assert.equal(hm.avg, 0.75, "class average of students who started");
    const hmT = C.heatmap(ov, [or], { "1st": ["Ava R."] }); assert.equal(hmT.rows[0].cells[0].c, "g"); assert.equal(hmT.rows[0].cells[8].c, "o"); assert.equal(hmT.rows[0].cells[8].pts, 5);
    // grade table: Avg per student and the class average per assignment
    const gt = C.gradeTable([{ def: hdef, rows: hr }, { def: ov, rows: [or] }], ["Ava R.", "Ben S."]);
    assert.equal(gt.cols[0].avg, 0.75); assert.equal(gt.rows[0].avg, (1 + 0.95) / 2); assert.ok(C.tableCsv(gt).split("\n")[1].startsWith('"Class average"'));
    console.log("ok DeltaMath + Magma spec examples");
}

// Dec 5: corrections for a paper test (spec 1.6 "Unlinked")
{
    const P = (n, tag) => Array.from({ length: n }, (_, j) => C.cleanItem({ q: tag + j, a: String(j + 10) }));
    const right = (k, i) => ({ k, i, y: String(i + 10), o: 1, t: 5, at: 1 });
    const def = { id: "pp", type: "fix", code: "121212", opts: Object.assign({}, C.PAPER_NEW), skills: [{ k: "p7.6", name: "7.6", std: "7.6", pool: P(12, "a") }, { k: "p7.7", name: "7.7", std: "7.7", pool: P(12, "b") }, { k: "p7.8", name: "7.8", std: "7.8", pool: P(12, "c") }],
        paper: { le: "lost", qs: [{ pts: 10, std: "7.6" }, { pts: 10, std: "7.6" }, { pts: 10, std: "7.7" }, { pts: 10, std: "7.8" }, { pts: 10, std: "7.6" }] } };
    assert.ok(C.isPaper(def)); assert.equal(C.paperTotal(def), 50); assert.equal(C.fixAdd(def), 2);
    // the numbers must add up: 50 − (10 + 5 + 0 + 0 + 10) = 25
    assert.equal(C.paperCheck(def, 25, [10, 5, 0, 0, 10]).ok, true);
    assert.equal(C.paperCheck(def, 30, [10, 5, 0, 0, 10]).err, "total", "a mismatch with the total is turned back");
    assert.equal(C.paperCheck(def, 25, [10, 5, 0, 0, 11]).err, "q", "more than a question's points is turned back");
    assert.equal(C.paperCheck(def, 25, [10, 5, 0, "", 10]).err, "q", "a blank is turned back");
    assert.equal(C.paperCheck(Object.assign({}, def, { paper: Object.assign({}, def.paper, { le: "earned" }) }), 25, [0, 5, 10, 10, 0]).ok, true, "points earned works too");
    // Required + Add (spec 1.6): 7.6 missed on 3 questions → 4 + 2 + 2 = 8; 7.7 missed on none → nothing; 7.8 once → 4
    assert.deepEqual(C.paperPlan(def, [10, 5, 0, 3, 10]), [{ k: 0, n: 3, need: 8 }, { k: 2, n: 1, need: 4 }]);
    assert.deepEqual(C.paperPlan(Object.assign({}, def, { opts: { fixNeed: 3, fixAdd: 2 } }), [1, 1, 0, 0, 1]), [{ k: 0, n: 3, need: 7 }], "help center: Required 3, Add 2 → 3, 5, 7");
    // scoring: test 50%, half the work done → 50% + 50% × 50% × 50%
    const ans = { t: { y: "25", at: 1 }, q0: { y: "10", at: 1 }, q1: { y: "5", at: 1 }, q2: { y: "0", at: 1 }, q3: { y: "0", at: 1 }, q4: { y: "10", at: 1 } };
    const lg = [0, 1, 2, 3].map((i) => right(0, i));   // 4 of 8 on 7.6
    const row = (a, l) => C.scoreRows(def, C.joinEntries([{ id: "u", data: { per: "2nd", ni: 0, ans: a, lg: l } }], { "2nd": ["Ava R."] }))[0];
    const r1 = row(ans, lg);
    assert.equal(r1.before, 0.5); assert.equal(r1.grade, 0.5, "only 7.6 to fix, 4 of 8"); assert.equal(r1.after, 0.625); assert.equal(r1.started, true);
    const r2 = row(ans, lg.concat([4, 5, 6, 7].map((i) => right(0, i))));
    assert.equal(r2.after, 0.75, "every miss fixed: 50 → 75 at 50% Credit Back (the tooltip's 60 → 80 rule)");
    const bad = row(Object.assign({}, ans, { t: { y: "40", at: 1 } }), lg); assert.equal(bad.after, null, "numbers that don't add up count for nothing");
    // the teacher's fix of an entry wins
    const fixed = C.scoreRows(Object.assign({}, def, { pov: { "2nd|#0": { t: 40, q: [10, 0, 0, 0, 0] } } }), C.joinEntries([{ id: "u", data: { per: "2nd", ni: 0, ans, lg } }], { "2nd": ["Ava R."] }))[0];
    assert.equal(fixed.before, 0.8); assert.equal(fixed.parts[0].need, 4, "one 7.6 question missed now"); assert.equal(fixed.paper.by, "teacher");
    // what students read: the questions and the skills with their problems, never anything about other tests
    const pub = C.publicDoc(def, { "2nd": ["Ava R."] }, "uid");
    assert.deepEqual(pub.paper.qs.map((q) => q.k), [0, 0, 1, 2, 0]); assert.equal(pub.opts.fixAdd, 2); assert.equal(pub.opts.fixNeed, 4);
    // the heatmap names standards, not question numbers
    assert.equal(C.heatmap(def, [r1], { "2nd": ["Ava R."] }).cols[0].label, "7.6");
    // nothing missed: nothing to practice, the grade stays
    const none = row({ t: { y: "50", at: 1 }, q0: { y: "0" }, q1: { y: "0" }, q2: { y: "0" }, q3: { y: "0" }, q4: { y: "0" } }, []);
    assert.equal(none.parts.length, 0); assert.equal(none.after, 1);
    console.log("ok paper-test corrections");
}

// Dec 5: follow-up groups (Magma's trios, Anchor Board's cutoffs: 80% / 50%), made as drafts
{
    const pool = [1, 1, 2, 2, 3, 3].map((lvl, j) => C.cleanItem({ q: "f" + j, a: String(j), lvl }));
    const def = { id: "src", title: "Unit test", type: "practice", cls: "7th", code: "131313", opts: { need: 1 }, skills: [{ k: "a", name: "7.6 A", std: "7.6", pool, gen: ["7.6.g01"] }, { k: "b", name: "7.6 again", std: "7.6", pool }] };
    const rows = [{ key: "1st|#0", per: "1st", ni: 0, nm: "Ava R.", started: true, grade: 0.9 }, { key: "1st|#1", per: "1st", ni: 1, nm: "Ben S.", started: true, grade: 0.8 },
        { key: "2nd|#0", per: "2nd", ni: 0, nm: "Cy T.", started: true, grade: 0.79 }, { key: "1st|#2", per: "1st", ni: 2, nm: "Di U.", started: true, grade: 0.4, withFix: 0.55 },
        { key: "1st|#3", per: "1st", ni: 3, nm: "Ed V.", started: true, grade: 0.1 }, { key: "1st|#4", per: "1st", ni: 4, nm: "Flo W.", started: false, grade: 0 }, { key: "1st|zed", per: "1st", ni: -1, nm: "Zed", started: true, grade: 0.2 }];
    const G = C.followGroups(def, rows);
    assert.deepEqual(G.map((b) => b.who.map((x) => x.nm)), [["Ava R.", "Ben S."], ["Di U.", "Cy T."], ["Ed V."]], "80% is the top group; corrections count; not started and typed-in names are left out");
    const d = C.followDraft(def, G[2], "n1", 5);
    assert.equal(d.status, "draft", "made as a draft, never assigned"); assert.equal(d.type, "practice"); assert.deepEqual(d.periods, ["1st"]);
    assert.equal(d.skills.length, 1, "one skill per standard"); assert.deepEqual(d.skills[0].pool.map((x) => x.lvl), [1, 1, 2, 2], "on-ramp and on-level"); assert.deepEqual(d.skills[0].gen, ["7.6.g01"]);
    assert.deepEqual(C.followDraft(def, G[0], "n2").skills[0].pool.map((x) => x.lvl), [3, 3], "stretch for the top group");
    assert.deepEqual(C.followDraft(def, G[1], "n3").periods.sort(), ["1st", "2nd"]);
    assert.deepEqual(C.followNames(d, { "1st": ["Ava R.", "Ben S.", "Di U.", "Ed V."] }), { "1st": ["", "", "", "Ed V."] }, "only the group's names");
    assert.equal(C.publicDoc(Object.assign({}, d, { code: "141414", status: "open" }), {}, "uid").one, true, "no \"My name isn't here\" on a follow-up");
    assert.equal(C.followLabel("mid"), "Developing");
    console.log("ok follow-up groups");
}
console.log("ok");
// Dec 5: calculator per assignment (off unless set)
{ const base = { id: "c1", title: "T", type: "practice", code: "111111", opts: { need: 2 }, skills: [] };
  assert.equal(C.publicDoc(base, {}, "u").opts.calc, "");
  assert.equal(C.publicDoc(Object.assign({}, base, { opts: { need: 2, calc: "sci" } }), {}, "u").opts.calc, "sci");
  assert.equal(C.publicDoc(Object.assign({}, base, { opts: { need: 2, calc: "graph" } }), {}, "u").opts.calc, "");
  assert.equal(C.calcOf({ calc: "basic" }), "basic"); assert.equal(C.calcOf(null), "");
  console.log("ok calculator setting"); }
// Dec 5: live class controls
{ assert.equal(C.liveClean(null), null); assert.equal(C.liveClean({ per: "1st", st: "dance" }), null); assert.equal(C.liveClean({ st: "go" }), null);
  const l = C.liveClean({ per: "1st", st: "pause", fz: 1, pace: "3.7", hide: 0, extra: "x" });
  assert.deepEqual(l, { per: "1st", st: "pause", fz: true, pace: 3, at: 0 });
  const pub = C.publicDoc({ id: "l1", title: "T", type: "test", code: "222222", opts: {}, skills: [], live: { per: "2nd", st: "go", pace: 2 } }, {}, "u");
  assert.equal(pub.live.st, "go"); assert.equal(C.liveFor(pub, "2nd").pace, 2); assert.equal(C.liveFor(pub, "1st"), null); assert.equal(C.liveFor(pub, ""), null);
  assert.equal(C.publicDoc({ id: "l2", title: "T", type: "practice", code: "222223", opts: {}, skills: [] }, {}, "u").live, null);
  assert.equal(C.livePaced(null, 9), true); assert.equal(C.livePaced({ pace: 0 }, 9), true); assert.equal(C.livePaced({ pace: 2 }, 1), true); assert.equal(C.livePaced({ pace: 2 }, 2), false);
  console.log("ok live controls"); }
// Dec 5: long answer choices (over 80 characters) are kept whole and the right one counts; old cut copies still count.
{ const long = "No, because the lines have the same slope (40) and different y-intercepts (25 and 60), so they never cross.";
  const other = "No, because the lines have the same slope (40) and different y-intercepts (25 and 60), so they always cross.";
  const x = C.cleanItem({ q: "Plans", a: long, choices: ["Yes", long, "Maybe"] });
  assert.equal(x.ch[1], long); assert.equal(x.a, long); assert.equal(C.isRight(x, long), true); assert.equal(C.isRight(x, "Yes"), false);
  const old = { q: "Plans", a: long, al: [], ch: ["Yes", long.slice(0, 80).trim(), "Maybe"] };   // made before Dec 5
  assert.equal(C.isRight(old, long.slice(0, 80).trim()), true); assert.equal(C.isRight(old, "Yes"), false);
  const twin = { q: "Plans", a: long, al: [], ch: [long.slice(0, 80).trim(), other.slice(0, 80).trim()] };   // two choices cut the same: no guess
  assert.equal(C.isRight(twin, long.slice(0, 80).trim()), false);
  assert.equal(C.cleanItem({ q: "q", a: "a", choices: ["a", "x".repeat(300)] }).ch[1].length, C.ANS_MAX);
  console.log("ok long choices"); }
// Dec 5 (Eddie): "At test completion" shows the score at once and holds the solutions until the due time or close.
{ const now = 1e12, base = { id: "t9", type: "test", status: "open", opts: { shown: "done", sol: "yes" }, skills: [{ k: "a", pool: [{ q: "1+1", a: "2" }] }] };
  const r = { points: 1, of: 1, parts: [{ y: "2", ok: true }], shown: [0] };
  const early = C.resultDoc(Object.assign({}, base, { due: now + 3600e3 }), r, null, now);
  assert.equal(early.q, undefined); assert.equal(early.later, 1); assert.equal(early.pts, 1);
  const after = C.resultDoc(Object.assign({}, base, { due: now - 1 }), r, null, now); assert.ok(Array.isArray(after.q)); assert.equal(after.later, undefined);
  assert.ok(Array.isArray(C.resultDoc(Object.assign({}, base, { status: "closed" }), r, null, now).q));   // closed with no due date
  assert.equal(C.resultDoc(base, r, null, now).later, 1);                                                 // open, no due date: held
  assert.equal(C.nextRelease(Object.assign({}, base, { due: now + 5 }), now), now + 5);
  assert.ok(Array.isArray(C.resultDoc(Object.assign({}, base, { due: now + 9 }), r, "answers", now).q)); // the teacher's own Release answers still works
  const off = C.resultDoc(Object.assign({}, base, { opts: { shown: "done", sol: "no" }, due: now + 9 }), r, null, now); assert.equal(off.later, undefined);
  console.log("ok answers after due"); }
// Dec 10 (Eddie): an assignment for students picked in the builder
{ const roster = { "1st": ["Ana B.", "Ben C.", "Cy D."], "2nd": ["Di E.", "Ed F."] };
  const d = { id: "p1", type: "test", periods: ["1st", "2nd"], pick: { "1st": [2, 0], "2nd": [] }, skills: [] };
  assert.equal(C.isPick(d), true); assert.equal(C.isPick({ pick: {}, grp: { who: {} } }), false); assert.equal(C.isPick({}), false);
  assert.deepEqual([...C.pickIn(d, "1st")].sort(), [0, 2]); assert.equal(C.pickIn({}, "1st"), null);
  assert.equal(C.pickCount(d), 2);
  assert.deepEqual(C.pickNames(d, roster), { "1st": ["Ana B.", "", "Cy D."] });   // 2nd: nobody picked, no list
  assert.equal(C.publicDoc(d, {}, "u").one, true); assert.equal(C.publicDoc({ type: "test", skills: [] }, {}, "u").one, false);
  const draft = JSON.parse(JSON.stringify(d)); C.pickTidy(draft, false); assert.deepEqual(draft.periods, ["1st", "2nd"]); assert.deepEqual(draft.pick, { "1st": [0, 2] });
  const live = JSON.parse(JSON.stringify(d)); live.pick["3rd"] = [1]; C.pickTidy(live, true); assert.deepEqual(live.periods, ["1st"]); assert.deepEqual(live.pick, { "1st": [0, 2] });
  const all = { periods: ["1st"], pick: null }; C.pickTidy(all, true); assert.equal("pick" in all, false);
  const empty = { periods: ["1st"], pick: {} }; C.pickTidy(empty, false); assert.equal(C.isPick(empty), true); assert.equal(C.pickCount(empty), 0);
  console.log("ok picked students"); }
