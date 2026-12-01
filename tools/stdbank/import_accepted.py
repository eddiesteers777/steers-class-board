"""Import accepted-answer lists (other ways to write the same right answer) for standards-bank problems.

    python3 tools/stdbank/import_accepted.py LISTS.json [--out tools/stdbank/accepted_2026_12.json] [--report REPORT.json]

LISTS.json: a list of problems { id, std, q, a, choices?, accepted_answers: [canonical, alternates...] } (Dec 1, 2026:
gemini-accepted-answers-678-combined.json, Sets 1-3 of 6th, 7th and 8th grade). Each problem is matched to the LIVE bank
question (tools/stdbank/more_2026_11*.json and g6.json, by Gemini id or by the question text with notation set aside), and
its list is kept only when the live answer is the same answer (Eddie, Dec 1: leave out the problems whose answer changed and
the ones not found, until their lists are made again from the live bank). The live bank's answer stays the answer students and
the key see; the list only adds forms the live check-in checker accepts. An alternate that reads the same as a wrong choice
is dropped. Output: { course: { live question text: [alternates] } }, which tools/stdbank/build.py turns into
data/stdbank/accepted.js keyed by problem id. The report lists every problem left out and why.
"""
import json, os, re, sys, argparse

HERE = os.path.dirname(os.path.abspath(__file__))
SUP = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹⁻", "0123456789-")


def N(s):
    """An answer with notation set aside: § and $, − and -, superscripts and ^{}, {a/b} and a/b, spaces, case, a final period."""
    s = str(s)
    s = re.sub(r"([0-9a-zA-Z)])([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)", lambda m: m.group(1) + "^" + m.group(2).translate(SUP), s)
    s = s.replace("§", "$").replace("−", "-").replace("–", "-").replace("×", "x").replace("·", "*")
    s = re.sub(r"\^\{([^{}]*)\}", r"^\1", s)
    s = re.sub(r"(\d)\{(\d+)/(\d+)\}", r"\1 \2/\3", s)
    s = re.sub(r"\{([^{}]*)/([^{}]*)\}", r"\1/\2", s)
    return re.sub(r"\s+", "", s).lower().rstrip(".")


def live_bank():
    """Every live Gemini-set problem: by Gemini id (src) and by question text, with its course."""
    out = {}
    def add(x, course):
        out.setdefault(("q", N(x["q"])), []).append((course, x))
        if x.get("src"): out.setdefault(("src", x["src"]), []).append((course, x))
    for name in ("more_2026_11.json", "more_2026_11_set2.json", "more_2026_11_set3.json"):
        with open(os.path.join(HERE, name), encoding="utf-8") as f:
            for course, lst in json.load(f).items():
                for x in lst: add(x, course)
    with open(os.path.join(HERE, "g6.json"), encoding="utf-8") as f:
        for x in json.load(f): add(x, "g6")
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("lists"); ap.add_argument("--out", default=os.path.join(HERE, "accepted_2026_12.json")); ap.add_argument("--report")
    a = ap.parse_args()
    with open(a.lists, encoding="utf-8") as f: src = json.load(f)
    bank = live_bank()
    out, report = {}, {"changed": [], "not_found": [], "dropped_alternates": []}
    kept = alts = 0
    for p in src:
        m = bank.get(("src", p["id"])) or bank.get(("q", N(p["q"])))
        if not m:
            report["not_found"].append({"id": p["id"], "q": p["q"], "a": p["a"]}); continue
        course, x = m[0]
        listed = [N(v) for v in p.get("accepted_answers") or []]
        if N(x["a"]) != N(p["a"]) and N(x["a"]) not in listed:   # a different answer (problem replaced or answer corrected): leave out
            report["changed"].append({"id": p["id"], "list_answer": p["a"], "live_q": x["q"], "live_answer": x["a"]}); continue
        wrong = {N(c) for c in (x.get("choices") or []) if N(c) != N(x["a"])}
        keep = []
        for v in (p.get("accepted_answers") or [])[1:]:
            if N(v) in wrong:
                report["dropped_alternates"].append({"id": p["id"], "alternate": v, "why": "reads the same as a wrong choice"}); continue
            if v != x["a"] and v not in keep: keep.append(v)   # every other way to write it, notation variants included
        if p["a"] != x["a"] and p["a"] not in keep: keep.insert(0, p["a"])   # the list's own canonical, in its notation, is another way to write the live answer
        out.setdefault(course, {})[x["q"]] = keep
        kept += 1; alts += len(keep)
    with open(a.out, "w", encoding="utf-8") as f: json.dump(out, f, ensure_ascii=False, indent=0)
    print("kept %d problems (%d alternates); changed answer %d; not found %d; alternates dropped %d" % (kept, alts, len(report["changed"]), len(report["not_found"]), len(report["dropped_alternates"])))
    if a.report:
        with open(a.report, "w", encoding="utf-8") as f: json.dump(report, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
