"""More standards-bank problems, added after the first 810.

more_2026_11.json holds 845 problems first drafted in Gemini (Nov 2026), then checked by hand one by one: every answer
re-solved, every code matched to data/standards.js, every key found in its choices, no repeats of the live bank, and
the text rewritten in the board's notation (− for minus, {a/b} fractions, ² ³ and ^{...} powers, § for a dollar sign).
They are added at the END of each course's list, so the ids of the first 810 (and their Vault Raid steps) don't move.

more_2026_11_set2.json (Nov 26, 2026) is Set 2: 9 more Gemini problems per standard (837 for 7th, 8th and Algebra I),
checked the same way, added after Set 1 so no earlier id moves. "src" is Gemini's id, kept only in the JSON for tracing
(and for matching Vault Raid steps when they are written); it is not copied into the bank.

more_2026_11_set3.json (Nov 27, 2026) is Set 3: 9 more Gemini problems per standard (837 for 7th, 8th and Algebra I),
checked the same way and added after Set 2, so no earlier id moves. 6th Set 3 is appended to g6.json.

more_2026_12_set4.json (Dec 3, 2026) is Set 4: 9 more Gemini problems per standard, staged by import_set4.py (fractions set in
board notation, a few problems held back and sent for repair), added after Set 3. 6th Set 4 is appended to g6.json the same way.
Hints for Set 4 are in hints_2026_12.json (not built into the bank: nothing shows a hint yet).

words_2026_12.json (Dec 9, 2026) is 36 word problems for 7th grade (9 each for 7.1, 7.3, 7.5 and 7.8), picked from the GSM8K
test set (github.com/openai/grade-school-math, MIT licence, (c) 2021 OpenAI; licence text in data/stdbank/gsm8k.LICENSE).
Each one was re-solved by hand, lightly reworded for the board (§ for dollars, names and units made plain), and given
Vault Raid steps ("steps") and a Show Steps setup ("walk"). The setup is read by walks.py, not copied into the bank.
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))


def more(course):
    out = []
    for name in ("more_2026_11.json", "more_2026_11_set2.json", "more_2026_11_set3.json", "more_2026_12_set4.json", "words_2026_12.json"):
        with open(os.path.join(HERE, name), encoding="utf-8") as f:
            out += [{k: v for k, v in x.items() if k not in ("src", "walk")} for x in json.load(f).get(course, [])]
    return out
