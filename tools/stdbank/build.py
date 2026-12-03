"""Build the standards Question Bank: data/stdbank/<course>.js from tools/stdbank/<course>.py.

    python3 tools/stdbank/build.py

Each course file holds problems written for one set of Alabama standards. Every code and part letter is checked
against data/standards.js (built from Eddie's Alabama curriculum docs); a code that is not there stops the build.
Answers are computed from the same numbers that write each question wherever the math allows it.
"""
import importlib, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)

COURSES = [  # module, output, class it is written for, label
    ("g7", "g7", "7th", "7th Grade"),
    ("g8", "g8", "8th", "8th Grade"),
    ("alg1", "alg1", "8th-acc", "Algebra I (8th Accelerated)"),
    ("g2", "g2", "g2", "2nd Grade"),   # grades 2-6: tools/stdbank/g<N>.json through grades.py
    ("g3", "g3", "g3", "3rd Grade"),
    ("g4", "g4", "g4", "4th Grade"),
    ("g5", "g5", "g5", "5th Grade"),
    ("g6", "g6", "g6", "6th Grade"),
    ("geo", "geo", "geo", "Geometry"),   # high school: tools/stdbank/<course>.json through grades.py
    ("alg2", "alg2", "alg2", "Algebra II"),
    ("precalc", "precalc", "precalc", "Precalculus"),
    ("mm", "mm", "mm", "Math Modeling"),
    ("afm", "afm", "afm", "Finite Math"),
]
STRICT_STEPS = {"g2", "g3", "g4", "g5", "g6", "geo", "alg2", "precalc", "mm", "afm"}   # exactly 3 steps, each at most 80 characters (Eddie, Nov 24 2026)


def standards():
    js = "import('" + os.path.join(ROOT, "data/standards.js").replace("\\", "/") + "').then(m=>console.log(JSON.stringify(m.STANDARDS)))"
    return json.loads(subprocess.check_output(["node", "-e", js]))


def main():
    from walks import WALKS
    walk_out, walk_used = {}, set()
    S = standards()
    codes = {}
    for cls, c in S.items():
        for s in c["standards"]:
            codes.setdefault(s["code"], set(p["l"] for p in s["parts"]))
    total = 0
    # Accepted answers (Dec 1, 2026): other ways to write a problem's right answer, from tools/stdbank/accepted_*.json
    # ({ course: { question text: [alternates] } }, made by import_accepted.py), written to data/stdbank/accepted.js by id.
    accepted_src, accepted_out = {}, {}
    for fname in sorted(f for f in os.listdir(HERE) if f.startswith("accepted_") and f.endswith(".json")):
        with open(os.path.join(HERE, fname), encoding="utf-8") as f:
            for course, by_q in json.load(f).items():
                accepted_src.setdefault(course, {}).update(by_q)
    for mod, outname, cls, label in COURSES:
        try:
            m = importlib.import_module(mod)
        except ModuleNotFoundError:
            continue
        items, seen, count = [], set(), {}
        try:   # steps for Vault Raid's step-by-step help, by problem id (tools/stdbank/steps_<course>.py)
            steps = importlib.import_module("steps_" + mod).STEPS
        except ModuleNotFoundError:
            steps = {}
        for x in m.out:
            std = x["std"]
            if std not in codes:
                sys.exit("Unknown standard %s in %s: %s" % (std, mod, x["q"]))
            if std not in [s["code"] for s in S[cls]["standards"]]:
                sys.exit("%s is not a %s standard: %s" % (std, cls, x["q"]))
            if x.get("part") and x["part"] not in codes[std]:
                sys.exit("%s has no part %s: %s" % (std, x["part"], x["q"]))
            key = re.sub(r"\s+", " ", x["q"].lower()).strip()
            if key in seen:
                sys.exit("Same question twice: " + x["q"])
            seen.add(key)
            if not str(x["a"]).strip():
                sys.exit("No answer: " + x["q"])
            if x.get("choices") and x["a"] not in x["choices"]:
                sys.exit("Answer is not one of the choices: " + x["q"])
            if "$" in x["q"] + x["a"]:
                sys.exit("Use § for a dollar sign: " + x["q"])
            count[std] = count.get(std, 0) + 1
            o = {"id": "%s-%02d" % (std.replace(" ", ""), count[std])}
            o.update(x)
            st = steps.get(o["id"])
            if st is not None:
                if not (1 <= len(st) <= 4) or any(not t.strip() or len(t) > 200 for t in st):
                    sys.exit("Steps for %s: 1 to 4 steps, each under 200 characters" % o["id"])
                if mod in STRICT_STEPS and (len(st) != 3 or any(len(t) > 80 for t in st)):
                    sys.exit("Steps for %s: exactly 3 steps, each 80 characters or fewer" % o["id"])
                for t in st:
                    plain, prev = t.replace("^{", "{"), None   # ^{t} and ^{{1/2}} are raised powers
                    while plain != prev:
                        plain, prev = re.sub(r"\{[^{}]*\}", "", plain), plain
                    if "/" in plain or "^" in plain or "$" in t:
                        sys.exit("Steps for %s: write fractions as {3/4}, powers as ² or ^{t}, and § for a dollar sign: %s" % (o["id"], t))
                o["steps"] = st
            items.append(o)
            alts = accepted_src.get(mod, {}).get(x["q"])
            if alts:
                if x.get("choices") and any(re.sub(r"\s+", " ", str(v)).strip().lower() == re.sub(r"\s+", " ", str(c)).strip().lower() for v in alts for c in x["choices"] if c != x["a"]):
                    sys.exit("An accepted answer is a wrong choice: %s" % o["id"])
                accepted_out[o["id"]] = alts
            if x["q"] in WALKS:
                walk_out[o["id"]] = WALKS[x["q"]]
                walk_used.add(x["q"])
        # Picture questions (Dec 1, 2026): tools/stdbank/pictures_<date>.json, kept in their own list "pics" so only pages that
        # draw pictures (Worksheets' Graph Gallery) read them; Vault Raid, assignments and the board's Find panel keep reading "items".
        pics, pseen, pcount = [], set(), {}
        for fname in sorted(f for f in os.listdir(HERE) if f.startswith("pictures_") and f.endswith(".json")):
            with open(os.path.join(HERE, fname), encoding="utf-8") as f:
                for x in json.load(f).get(mod, []):
                    std = x["std"]
                    if std not in [s["code"] for s in S[cls]["standards"]]:
                        sys.exit("%s is not a %s standard (pictures): %s" % (std, cls, x["q"]))
                    if x.get("part") and x["part"] not in codes[std]:
                        sys.exit("%s has no part %s: %s" % (std, x["part"], x["q"]))
                    figs = re.findall(r"\[\[(graph|table|map)\s*(\{.*?\})\]\]", x["q"])
                    if not figs:
                        sys.exit("A picture question needs a [[graph]], [[table]] or [[map]]: " + x["q"])
                    for kind, spec in figs:
                        try: json.loads(spec)
                        except ValueError: sys.exit("The picture does not read (%s): %s" % (kind, x["q"]))
                    key = re.sub(r"\s+", " ", x["q"].lower()).strip()
                    if key in pseen or key in seen:
                        sys.exit("Same question twice: " + x["q"])
                    pseen.add(key)
                    if not x.get("choices") or x["a"] not in x["choices"]:
                        sys.exit("Answer is not one of the choices: " + x["q"])
                    if "$" in x["q"] + x["a"] + "".join(x["choices"]):
                        sys.exit("Use § for a dollar sign: " + x["q"])
                    if not (1 <= len(x.get("steps") or []) <= 4) or any(not t.strip() or len(t) > 200 or "/" in re.sub(r"\{[^{}]*\}", "", t) for t in x["steps"]):
                        sys.exit("Steps for a picture question: 1 to 4, under 200 characters, fractions as {3/4}: " + x["q"])
                    pcount[std] = pcount.get(std, 0) + 1
                    o = {"id": "%s-P%02d" % (std.replace(" ", ""), pcount[std])}
                    o.update(x)
                    pics.append(o)
        missing = [s["code"] for s in S[cls]["standards"] if s["code"] not in count and (cls != "8th-acc" or s["code"].startswith("Alg"))]
        path = os.path.join(ROOT, "data/stdbank", outname + ".js")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write("// Standards Question Bank: %s. GENERATED by tools/stdbank/build.py from tools/stdbank/%s.\n" % (label, mod + (".json" if mod in STRICT_STEPS else ".py")))
            f.write("// Do not hand-edit; change the .py file and build again. Standards codes are checked against data/standards.js.\n")
            f.write("// Fields: id, std (Alabama code), part (letter), q, a, lvl (1 on-ramp, 2 on level, 3 stretch), choices, also (other right answers), steps (Vault Raid step help).\n")
            f.write("export default " + json.dumps(dict({"cls": cls, "label": label, "items": items}, **({"pics": pics} if pics else {})), ensure_ascii=False, indent=0).replace("\n", "") + ";\n")
        total += len(items)
        if pics: print("%-5s %4d picture questions" % (mod, len(pics)))
        print("%-5s %4d problems (%d with steps), %d standards%s" % (mod, len(items), sum(1 for i in items if i.get("steps")), len(count), ("; no problems yet for " + ", ".join(missing)) if missing else ""))
    print("total", total)
    want = sum(len(v) for v in accepted_src.values())
    if want and len(accepted_out) != want:
        sys.exit("Accepted answers: %d lists, but %d matched a problem (a question's wording changed?)" % (want, len(accepted_out)))
    path = os.path.join(ROOT, "data/stdbank/accepted.js")
    with open(path, "w", encoding="utf-8") as f:
        f.write("// Accepted answers: other ways to write each problem's right answer, by problem id. GENERATED by tools/stdbank/build.py\n")
        f.write("// from tools/stdbank/accepted_*.json (import_accepted.py). The problem's own answer (a) is always right too and is what students see.\n")
        f.write("// Read only by the live check-in checker (js/vaultCore.js sameAnswer with a list: an exact match, no near misses).\n")
        f.write("export default " + json.dumps(accepted_out, ensure_ascii=False, indent=0).replace("\n", "") + ";\n")
    print("accepted answers", len(accepted_out), "problems,", sum(len(v) for v in accepted_out.values()), "alternates")
    unused = [q for q in WALKS if q not in walk_used]
    if unused:
        sys.exit("Walkthrough setup for a problem that is not in the bank (did its wording change?): " + unused[0])
    path = os.path.join(ROOT, "data/stdbank/walk.js")
    with open(path, "w", encoding="utf-8") as f:
        f.write("// Walkthrough setups for standards-bank word problems, by problem id. GENERATED by tools/stdbank/build.py from tools/stdbank/walks.py.\n")
        f.write("// Only the equation or expression each story turns into; js/walk.js does the steps and checks them against the answer key.\n")
        f.write("export default " + json.dumps(walk_out, ensure_ascii=False, indent=0).replace("\n", "") + ";\n")
    print("walkthrough setups", len(walk_out))


if __name__ == "__main__":
    main()
