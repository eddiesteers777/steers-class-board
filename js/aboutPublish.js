/* ==========================================
   Anchor Board — keeps the Class Page's "About this class" up to date (Dec 1).
   refreshAbout(store, uid) reads the private syllabus (settings/about), the Standards page marks (standards/progress) and the
   Timeline order (standards/timeline), and writes each class's public copy to pub/{uid}/about/{cls} (js/classAbout.js).
   Called when the syllabus is saved (classinfo.html), when a week is posted (js/publish.js) and after standards are marked
   (js/standards.js, js/autoStandards.js), so "What we are learning" follows the marks with nothing to keep up.
   Only the Calera account starts from Eddie's syllabus; any other teacher's page shows About only after they save their own.
   Never throws to the caller's work: a failed refresh leaves the last public copy as it was.
========================================== */
import { ABOUT_CLASSES, defaultAbout, outcomesFor, aboutPublic } from "./classAbout.js?v=3";

const iso = (d) => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);

/** The first day of the nine weeks we are in (or the last one that started, over a break). */
export function nineWeeksStart(nineWeeks, todayIso) {
    let start = "";
    (nineWeeks || []).forEach((q) => { if (q.start <= todayIso) start = q.start; });
    return start;
}

/** Everything the public copies are made from. */
export async function aboutInputs(store, uid) {
    const get = async (rel) => { try { return (await store.rooms.get("teacher/" + uid + "/" + rel)) || null; } catch (e) { return null; } };
    const [saved, progress, timeline] = await Promise.all([get("settings/about"), get("standards/progress"), get("standards/timeline")]);
    return { saved, progress: progress || {}, timeline: timeline || {} };
}

/** Write pub/{uid}/about/{cls} for every class with a syllabus. inputs: from aboutInputs (or the editor's own copy). */
export async function refreshAbout(store, uid, inputs) {
    try {
        if (!store || !store.rooms || !uid) return 0;
        const [{ IS_CALERA }, T, { STANDARDS }, api, cal] = await Promise.all([
            import("./myStandards.js?v=2"), import("./timelineCore.js?v=4"), import("../data/standards.js?v=61"), import("./stdContent.js?v=2"), import("./schoolCal.js?v=59"),
        ]);
        const inp = inputs || (await aboutInputs(store, uid));
        const savedCls = (inp.saved && inp.saved.classes) || {};
        const list = IS_CALERA ? ABOUT_CLASSES : Object.keys(savedCls);
        const since = nineWeeksStart(cal.SCHOOL_YEAR.nineWeeks, iso(new Date()));
        let n = 0;
        for (const cls of list) {
            const a = savedCls[cls] || (IS_CALERA ? defaultAbout(cls) : null); if (!a) continue;
            if (a.off) { await store.rooms.save("pub/" + uid + "/about/" + cls, { cls, off: true, at: Date.now() }); n++; continue; }
            const lanes = T.lanesFor(cls, (inp.timeline || {})[cls]);
            const out = outcomesFor(cls, { progress: inp.progress, lanes, since, stds: STANDARDS, ican: api.icanOf, timelineNext: T.timelineNext });
            await store.rooms.save("pub/" + uid + "/about/" + cls, JSON.parse(JSON.stringify(aboutPublic(a, cls, out))));
            n++;
        }
        return n;
    } catch (e) { return 0; }
}
