# Gemini audit → Claude verify/implement handoff

Saved Dec 17 2026 at Eddie's request. Read by every Claude that builds this repo (school and personal); CLAUDE.md
points here.

Goal: Claude stays the primary builder. Gemini does some of the heavy lifting up front (first-pass audit, triage,
proposed fixes) so Claude starts from a checked shortlist instead of a blank page, which saves usage without handing
the work over to Gemini.

## Where Gemini's code comes from

An Apps Script in Eddie's Google Drive (project "AnchorBoard Code Sync", eddiesteers777@gmail.com) copies the code on
`main` into the Drive folder `AnchorBoard-Code` every hour when main changed:
`anchorboard-code-part1.md` … `part4.md` (about 2.3 MB each, files sorted by path; for example `js/boardApp.js` is in
part 2, `remote.html` in part 4). Each part starts with `Commit: <short hash> (<time>)`.

Included: `.html`, `.js`, `.mjs`, `.css`. Left out: `data/` (lessons, standards banks), `tools/` (tests and build
scripts), `js/vendor/`, `*.min.js`, `node_modules/`, and everything that isn't HTML/JS/CSS, including
`firestore.rules`, `firebase.json` and the `.md` files. Gemini can't see those, and the bundle can be up to an hour
behind `main`.

## Prompt 1 — give this to Gemini Notebook before an audit

Audit [remote.html and boardApp.js / the bundle parts] for glitches and upgrade opportunities. You are the first pass;
Claude is the primary builder and will verify everything and make the final calls. Do the up-front lifting so Claude
starts from a solid shortlist. For every finding, give me a table row with:

1. ID (G1, G2, …)
2. Severity: breaks something / wrong behavior / polish / idea
3. Exact location: file, function name, and the exact code snippet you are basing the claim on (quote it, do not
   paraphrase)
4. What happens now, and what should happen
5. Your proposed fix as a concrete code change, as small as possible
6. Confidence: high / medium / low, and what you could not see (for example code past a cutoff, or files not in the
   bundle)
7. A quick manual test I can run to confirm the fix

Rules:
- Only report findings you can point to in code you actually read. Mark anything inferred as low confidence.
- Note the commit hash stamped at the top of the bundle you read.
- The bundle leaves out data/, tools/ (tests), third-party libraries and firestore.rules. Any claim about saving data,
  permissions or security rules is low confidence unless you can quote the code that does it.
- Rank findings by impact. Cap the list at the 10 that matter most; put the rest in a short "minor" list with one line
  each.
- Do not rewrite whole files. Small, targeted fixes only.

## Prompt 2 — paste this to Claude with Gemini's findings

Gemini Notebook did a first-pass audit of AnchorBoard [remote.html/boardApp.js] from a Drive bundle stamped commit
[HASH] and produced the findings below. You are still the primary builder and final judge — Gemini just did some
up-front lifting to save usage. Start from its shortlist instead of re-auditing everything from scratch, but use your
own judgment: expand beyond the list where a confirmed issue points to a bigger problem, and say when you do.

For each finding:
1. Check the quoted snippet against the current repo on main. If the code has changed since [HASH], or the claim is
   wrong/stale, say so in one line and skip it. Do not fix problems that do not exist.
2. For confirmed findings, implement the smallest fix that works. Prefer Gemini's proposed fix if it is correct; if
   not, say why in one line and do the correct minimal version.
3. Work branch-only. One branch, one PR for the confirmed set, grouped in small commits by finding ID (G1, G2, …) so I
   can drop any single one. Nothing merged or deployed until I say "push it".
4. Run the existing tests/checks for the files you touched. Add a test only where a confirmed bug would otherwise
   regress silently.
5. Report back as a table: ID | Gemini claim | verdict (confirmed / stale / wrong / partial) | what you changed | test
   result. Keep explanations short — the table is the report.

Anything rated "idea", and any new feature, goes under "Needs Eddie" as a short plan; do not build it (CLAUDE.md:
discussion-first for new features). If a finding needs a product decision from me rather than a code fix, list it
there too and do not implement it.

[PASTE GEMINI FINDINGS HERE]

## The loop

1. Apps Script re-bundles code to Drive hourly when main changes.
2. Gemini audits from the bundle/standalone files (Prompt 1 format).
3. Claude verifies + implements confirmed findings, branch-only (Prompt 2), Eddie reviews and says "push it".
4. Merge auto-deploys to Firebase; next hourly sync updates the Drive bundle, so Gemini's next audit starts from
   current code.
