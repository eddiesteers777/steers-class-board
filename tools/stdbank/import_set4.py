"""Stage Set 4 of the standards bank (Dec 3, 2026): 9 more Gemini problems per middle-school standard (1,089: 6th 252,
7th 198, 8th 270, Algebra I 369), 3 at each level, each with a one-sentence hint (80 characters at most).

    python3 tools/stdbank/import_set4.py GEMINI_SET4.json [--report REPORT.json] [--dry]

What it does (branch staging only, nothing is built into data/ until build.py runs):
  - sets fractions in board notation, as the live bank writes them: {7/12}, 1{3/5}, {y/x}, ^{{1/5}}  (every change is counted
    in the report; a field with a fraction it cannot set safely is held back, not guessed at)
  - leaves out HELD problems (HOLD below: a repeat of a live question, a keyed answer that is not quite true) and sends them back
  - writes 7th, 8th and Algebra I to more_2026_12_set4.json (read by more.py, after Set 3) and appends 6th to g6.json
    ("src" is Gemini's id, kept only in the JSON for tracing; ids are numbered by build.py, after Set 3, so no earlier id moves)
  - writes the hints to hints_2026_12.json by question text ({course: {question: hint}}), apart from the problems: the bank
    has no hint field today and nothing shows one, so a hint problem never blocks a problem; hints flagged as giving the answer
    away are left out of that file and listed in the report
Re-running is safe: g6.json rows are matched by "src" and never added twice.
"""
import json, os, re, sys, argparse

HERE = os.path.dirname(os.path.abspath(__file__))
NUM = r"[−-]?\d+(?:\.\d+)?"

# Problems left out, with the reason (checked by hand, Dec 3, 2026). Each goes back to be fixed and sent again.
HOLD = {
    "8.7-L1-10": "Same question as live 8.7-09 apart from capital letters ('Which equation represents a PROPORTIONAL relationship between x and y?'); build.py refuses a repeated question. Reword the stem or change the topic.",
    "7.18-L3-11": "The keyed choice says the triangle is unique ONLY when the 30° angle is between the 8 cm and 12 cm sides. It is also unique when 30° is opposite the 12 cm side (sin A = 8·sin 30° ÷ 12 gives one triangle), so 'only when' is not true. Say 'two different triangles are possible when 30° is opposite the 8 cm side' or similar.",
}
# Hints that give the answer away are listed by the checkers' flags (hint_giveaway_ids.json, written by the review); they are
# left out of hints_2026_12.json, never changed here.


def fix(s):
    """Fractions in board notation. Returns the new text."""
    s = re.sub(r"\^\{(\s*" + NUM + r"\s*/\s*" + NUM + r"\s*)\}", lambda m: "^{{" + m.group(1).replace(" ", "") + "}}", s)           # 32^{1/5} -> 32^{{1/5}}
    s = re.sub(r"(?<![\w{/.])(\d+) (\d+)/(\d+)(?![\w}/])", r"\1{\2/\3}", s)                                                        # 2 1/3 -> 2{1/3}
    def par(m):   # (5/6)z -> {5/6}z; but ({1/3})^{x} and ({1/2})³ keep their parentheses (a fraction to a power), and so does a remark like (36/60)
        i, j = m.start(), m.end()
        nxt = s[j:j + 1]; prv = s[:i].rstrip()[-1:]
        inner = m.group(1).strip() + "/" + m.group(2)
        if nxt == "^" or nxt in "²³⁴": return "({" + inner + "})"
        if nxt.isalpha() or nxt in "(π" or prv == "" or prv in "=×÷+−·(,:;-": return "{" + inner + "}"
        return "({" + inner + "})"
    s = re.sub(r"\((\s*" + NUM + r")/(\d+)\s*\)", par, s)
    s = re.sub(r"(?<![\w{/.])(" + NUM + r")/(\d+)(?![\w}/])", r"{\1/\2}", s)                                                        # 7/12 -> {7/12}
    # one letter over a letter or number (y/x, 12/b, k/12, W/b); not units (§15/sack) and not N/A
    def lt(m):
        a, b = m.group(1), m.group(2)
        if (a + "/" + b).upper() == "N/A" or not (a.isalpha() or b.isalpha()):
            return m.group(0)
        return "{" + a + "/" + b + "}"
    s = re.sub(r"(?<![\w{/.])([A-Za-z]|\d+)/([A-Za-z]|\d+)(?![\w}/])", lt, s)
    # a quotient written with spaces and simple parts: 20 / r^{5} -> {20/r^{5}}, (24t^{−3}) / (8t²) -> {24t^{−3}/8t²}
    part = r"(?:\([^()\s]+\)|[\w§.−]+(?:\^\{[^{}]*\})?[²³⁴]?)"
    s = re.sub(r"(?<![\w})²³⁴])(" + part + r") / (" + part + r")", lambda m: "{" + m.group(1).strip("()") + "/" + m.group(2).strip("()") + "}", s)
    return s


def unset(s):
    """True when a slash is still outside braces (a fraction this script could not set safely)."""
    prev = None
    while prev != s:   # take out balanced {...} from the inside out; a slash that is left was never in a fraction
        prev, s = s, re.sub(r"\{[^{}]*\}", "", s)
    s = re.sub(r"N/A|(?<![A-Za-z])[§\d.]+/[A-Za-z]{2,}", "", s)   # N/A and a unit rate (§15/sack) are words, not fractions
    return "/" in s


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("--report"); ap.add_argument("--dry", action="store_true")
    ap.add_argument("--giveaway", default=os.path.join(HERE, "hint_giveaway_ids.json"))
    a = ap.parse_args()
    with open(a.src, encoding="utf-8") as f: rows = json.load(f)
    give = set(json.load(open(a.giveaway, encoding="utf-8"))) if os.path.exists(a.giveaway) else set()
    course_of = lambda x: "alg1" if x["std"].startswith("Alg I") else "g" + x["std"].split(".")[0]
    by, hints, rep = {}, {}, {"held": [], "notation_unset": [], "hints_left_out": [], "fields_changed": 0}
    for x in rows:
        c = course_of(x)
        if x["id"] in HOLD:
            rep["held"].append({"id": x["id"], "why": HOLD[x["id"]]}); continue
        o = {"src": x["id"], "std": x["std"]}
        if x.get("part"): o["part"] = x["part"]
        for k in ("q", "a"):
            n = fix(x[k]); rep["fields_changed"] += n != x[k]; o[k] = n
        o["lvl"] = x["lvl"]
        o["choices"] = []
        for ch in x["choices"]:
            n = fix(ch); rep["fields_changed"] += n != ch; o["choices"].append(n)
        if o["a"] not in o["choices"]:
            sys.exit("answer lost its choice after notation: " + x["id"])
        bad = [t for t in [o["q"], o["a"]] + o["choices"] if unset(t)]
        if bad:
            rep["held"].append({"id": x["id"], "why": "A fraction the script could not set in {a/b} form safely: " + bad[0][:120]})
            rep["notation_unset"].append(x["id"]); continue
        by.setdefault(c, []).append(o)
        h = fix(x["hint"]); rep["fields_changed"] += h != x["hint"]
        if x["id"] in give: rep["hints_left_out"].append(x["id"])
        elif unset(h) or len(h) > 80: rep["hints_left_out"].append(x["id"])
        else: hints.setdefault(c, {})[o["q"]] = h
    total = sum(len(v) for v in by.values())
    print("staged %d problems (%s); held %d; fields set in board notation %d; hints kept %d, left out %d" % (
        total, ", ".join("%s %d" % (k, len(v)) for k, v in sorted(by.items())), len(rep["held"]), rep["fields_changed"], sum(len(v) for v in hints.values()), len(rep["hints_left_out"])))
    if not a.dry:
        out = {c: by[c] for c in ("g7", "g8", "alg1") if c in by}
        with open(os.path.join(HERE, "more_2026_12_set4.json"), "w", encoding="utf-8") as f: json.dump(out, f, ensure_ascii=False, indent=0)
        g6p = os.path.join(HERE, "g6.json")
        g6 = json.load(open(g6p, encoding="utf-8")); have = {r.get("src") for r in g6}
        add = [r for r in by.get("g6", []) if r["src"] not in have]
        if add:
            with open(g6p, "w", encoding="utf-8") as f: json.dump(g6 + add, f, ensure_ascii=False, indent=0)
        with open(os.path.join(HERE, "hints_2026_12.json"), "w", encoding="utf-8") as f: json.dump(hints, f, ensure_ascii=False, indent=0)
        print("wrote more_2026_12_set4.json, hints_2026_12.json; added %d rows to g6.json" % len(add))
    if a.report:
        with open(a.report, "w", encoding="utf-8") as f: json.dump(rep, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
