# AnchorBoard — Copilot instructions

AnchorBoard is a teacher-led classroom board + Chromebook remote for Eddie
Steers, middle school math teacher (7th Regular, 8th Regular, 8th Accelerated).
Live at https://anchorboard.web.app. Every merge to main auto-deploys, so treat
main as production.

## Hard rules
- Work on your copilot/... branch only. Open a DRAFT pull request. Never merge.
- Implement exactly what the issue's change package says. If the package and
  the current code disagree, stop and comment on the PR instead of improvising.
- Smallest diff that does the job. No unrelated refactors, renames, or formatting.
- First names only for students. Never add student data, rosters, or records.
- Never delete assignments, data, or files unless the issue explicitly says so.
- Do not change Firestore rules, auth, or deploy workflows unless the issue
  explicitly says so.
- Match existing code style (vanilla JS modules, existing CSS variables:
  navy #081B45, amber #F2B33D). Mobile-first, board-readable.

## Before opening the PR
- Run the checks named in the issue; report results in the PR description.
- List every file changed and why, mapped to the change package sections.
- Flag anything you could not verify.
