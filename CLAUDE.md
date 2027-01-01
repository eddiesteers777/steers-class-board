# CLAUDE.md — Anchor Board

Teacher-led classroom board for Eddie Steers, middle school math teacher at Calera Middle School
(Shelby County, Alabama). Classes: 7th Regular, 8th Regular, 8th Accelerated. A Promethean board view
for students, a Chromebook Remote that drives it, and student pages, all synced through Firebase.
It is used in class every day. This is not a rebuild. It is the next layer on what exists.

- Live: https://anchorboard.web.app
- Repo: `eddiesteers777/steers-class-board` (public)
- Firebase project: `steers-class-board`

Keep this file under 200 lines. Rules and how-to-find-things go here. Dated status goes in `QUEUE.md`.
If a detail here disagrees with the live repo, the live repo wins. Say so and name the conflict.

## Read first

- `DESIGN.md` before changing how anything looks or behaves.
- `QUEUE.md`: search for the item you're working on and read only that. Finished items are in
  `QUEUE-ARCHIVE.md`, so search there too before building something "new". Never read either file whole.
- `README.md` says how each part works. Read the section you need.
- Check the head of `main` before every push. Other Claude sessions and tools push here too.
  Re-read any file you are about to overwrite, and never undo another session's live work.

## Scope

This file covers the website. Weekly math materials (agendas, guided notes, bellringers, homework,
slides, parent messages, modified versions) follow the Weekly Math Planning rules, not this file.
Don't start question-bank work unless Eddie asks for it.

## Where things are

- Teacher pages: `remote.html` (Chromebook), `board.html` (Promethean), `studio.html` (Board Builder),
  `index.html` / `home.html`. Main app code is `js/boardApp.js`; live state is in `js/boardStore.js`.
- Week pipeline: `plan.html` → `review.html` → Approve → board and Library.
- Week files: `data/weekN.js`, listed in `data/weeks.js`, built by `tools/weekly_kit/build_week.py`.
- Standards: `data/standards.js` (Alabama Course of Study).
- Students: `hub.html`, `play.html` (Vault Raid, 6-digit code), `do.html` (assignments), class pages.
  Assignments are built in `assign.html`; grades are in `grades.html`. `js/fresh*.js` are templates that
  make new practice problems. They are code, not another problem store.
- Servers: `functions-hub/` (student hub), `functions-voice/` (read-aloud voice), `connector/`
  (the Claude connector, Cloudflare), `functions/` (parked, see Costs and keys).
- Firestore, under `teacher/{uid}/`: `board/state`, `standards/progress` (Not yet / Taught / Reteach /
  Teaching), `games/results`, `data/i_*` (Class Data imports), `rosters/all`.
- Tests: `node tools/<area>/<name>.test.mjs`. Most pages also open with `?demo` and no sign-in.

## Deploys

A push to `main` goes live by itself: the site, **`firestore.rules`** and the database rules.
`functions-hub/`, `functions-voice/` and `connector/` deploy when their files change.
If a change touches any rules file, say so before Eddie says "push it".

## Hard rules, not optional

- **Branch only. Nothing is merged or deployed until Eddie says "push it."**
- **Ask Eddie before clicking anything that merges, deletes, or turns something off.** Say in plain
  words what it does, what it ends, and what keeps working, then wait for the go-ahead.
- **First names only, everywhere.** No full names, dates of birth, student IDs or personal data of any
  kind in the product or the repo. A student is keyed by period plus first name; a first name that
  repeats in a period gets a name Eddie picks (for example "Lay").
- **Don't break what's working.** The current week, the board, the Remote and Vault Raid are used in
  class. Build alongside, and say plainly what you touched and what you deliberately did not.
- **Scores only go up.** Never copy IXL-style punitive scoring. Reward accuracy and strategy, not speed.
  Don't promise normed data, grade levels, percentiles or state-test prediction.
- The week-file schema in `data/weekN.js` is the contract. Don't change it without saying so.
- **New features: discuss first.** Read what's built, then bring back a short phased plan before coding.
- Never auto-assign work and never auto-place a student. Eddie taps to approve.
  Readiness bands: Secure 80%+, Developing 50–79%, Not yet under 50%.
- The 7th and 8th grade standards order is locked (v1). Don't reorder it without Eddie.
- Don't clear the bell-times "NOT re-checked" notice without Eddie's say-so.
- Verify on the live site or Firestore before calling anything done. Show the check, not just "done".

## Costs and keys

- The project is on the Firebase Blaze plan (since Dec 15 2026). Still keep costs low, and ask before
  adding anything that costs money.
- Claude reading student work or names (`functions/`: `checkWork`, `readNames`) is parked because it
  needs a paid API key. Don't deploy it or turn it on without Eddie. The free way is "Copy for Claude"
  in the Work replay.
- Desmos trial key: personal non-commercial use or a 90-day internal trial only. Selling Anchor Board
  needs a paid plan or a written addendum first. Never remove Desmos branding, and keep the key out of
  the repo and out of chat.
- Keep the model-training switch off on school accounts by default.
- Never put a secret in this repo. The Firebase web settings in `js/firebaseConfig.js` are public by
  design.

## Problem bank

- Lives in `data/stdbank/`. Don't make another problem store.
- A problem is `{id, std, part?, q, a, lvl, choices?}`. lvl 1 is the on-ramp, 2 on level, 3 stretch.
- Levels must really fit: L1 one-step entry, L2 on grade level, L3 stretch with ACAP rigor (unfamiliar
  settings, multi-step reasoning, explain / compare / fix the error, not just bigger numbers).
- Every problem is multiple choice, with answer positions spread evenly.
- Board notation (§, −, ×, ²), not plain text. The part letter goes in its own field only.

## Gemini audits

When Eddie pastes findings from a Gemini Notebook audit, follow `GEMINI_AUDIT.md` (Prompt 2): verify each
finding against current main, fix only confirmed ones, branch only, report as a table, and put ideas and
new features under "Needs Eddie". That file also says what the hourly Drive bundle Gemini reads does and
doesn't include.
