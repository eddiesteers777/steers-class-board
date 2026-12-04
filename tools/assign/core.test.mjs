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
console.log("ok");
