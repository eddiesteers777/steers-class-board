# Anchor Board (formerly Focal, formerly Steers Class Board)

Classroom display for Mr. Steers' math classes at Calera Middle School.
Live at https://anchorboard.web.app/ — the free Firebase address. No custom domain is used and nothing needs to be bought.

- `index.html` home: this week, with Open Remote and Open Board.
- `remote.html` the Chromebook: pick class, day and screen, run timers, show answers.
- `board.html` the Promethean: full screen, follows the Remote.
- `studio.html` the Board Builder. **Board** builds the board's look, panels and stickers; **Slides** builds a lesson's
  slides like Google Slides (`js/slideEditor.js`; `js/slides.js` the slide model, `js/slideView.js` the drawing).
  Saved under `teacher/{uid}/slides/` (one record per week|class|day, `daily` for every-day slides, `index`) and
  `teacher/{uid}/slideimg/` (pictures).
- `js/boardApp.js` the app (screens, timers, whiteboard). `js/boardStore.js` saves live state under `teacher/{uid}/` in Firestore.
- `data/weekN.js` one file of lesson content per week; `data/weeks.js` lists them.

## Other teachers (content packs)
The Calera weeks, periods and classes in `data/weeks.js` belong to Mr. Steers' account. `js/contentPack.js` gives each account a pack, saved once at `teacher/{uid}/settings/pack`:
- `calera`: every account that already had board, week or roster data before packs existed (so Mr. Steers' account is unchanged).
- `starter`: a brand-new account. It gets the made-up sample week (`data/demo-week.js`) and one sample class, and Home hides the Calera-only planning pages (Plan the Week, Week Review, Question Bank, Planner, Week Builder, Standards).
Signed out (the sub page) and student guests still see the Calera weeks. If the choice can't be read, the page shows the Calera weeks and saves nothing. `?pack=starter` or `?pack=calera` on a signed-in page sets it by hand.

A new (starter) account is sent from Home to `setup.html` once: name on the board, school, grades, subject, its classes and periods, and bell times. It saves to `teacher/{uid}/settings/setup` (`{ name, school, grades, subject, classes: [{ p, label, room }], done }`) and bell times to the same `settings/bells` Home uses. `data/weeks.js` then copies the sample week once per class, so the board, Remote, Home and Rosters show the teacher's own periods and class names. "Skip setup for now" also marks it done; Home's "Set up your classes" tile opens it again.
### School year (settings/calendar)
Setup step 4, and Home > Settings > School year (`setup.html#year`, any account), save the teacher's own year at `teacher/{uid}/settings/calendar` (`js/calendarRules.js` has the shape, the checks, the even split of grading periods and the paste reader; `js/myCalendar.js` reads and saves it). `js/schoolCal.js` gives every page that year, with the same `SCHOOL_YEAR` shape plus `CAL_SOURCE` ("saved" or "file") and `TERM_NAME` ("nine weeks", "semester", "trimester"). With nothing saved, or signed out, or in Node and `tools/`, it is `data/calendar.js`, exactly as before, so the Calera account is unchanged until it saves a year of its own (the Shelby County preset saves an exact copy; "Go back to the built-in Shelby County calendar" deletes it). A new teacher's Home follows the calendar once they save one, and treats every weekday as a school day before that. Tests: `node tools/calendar/core.test.mjs`.

### Courses and standards (settings/setup course, settings/standards)
Setup step 2 gives each class a course: Alabama Grade 7, Grade 8, Grade 8 Accelerated (`data/standards.js` 7th, 8th, 8th-acc), "My own standards" or "choose later" (`js/courseRules.js`, saved as `classes[i].course` in `settings/setup`, guessed from the class name until picked). The Standards page is open to new teachers: `js/myStandards.js` lists the account's classes (the Calera account keeps its three, unchanged) and the standards each follows. A class on "My own standards" gets a paste box on the Standards page (one standard per line, code first; a short line with no code starts a group), saved at `teacher/{uid}/settings/standards` keyed by class name, shown by group with no units, critical marks or Next up. Status marks save to `standards/progress` keyed by class id, as before. A class with no course links to `setup.html#classes`, which opens setup at step 2. Tests: `node tools/courses/core.test.mjs`.

### The teacher's name (js/teacherName.js)
Pages that show the teacher's name read it from `js/teacherName.js`: the Calera account is "Mr. Steers" (Math), as before; a new teacher's is the name typed in setup (`settings/setup` name and subject). It is used by the Versus game default, the lesson recording's file name (`Steers_…`, or the new teacher's surname) and the parent message's sign-off. The last name is kept on this device (`anchor-who`) so the signed-out sign-in page can show "Mr. Steers · Math"; a device that has never signed in shows "For teachers". Sign-in and connection messages say "Anchor Board", not "Calera Math". The privacy, terms and about pages and the "Made by" credit are unchanged.

The Calera-only pages (Plan the Week, Week Review, Question Bank, Planner, Week Builder, Timeline) load `js/caleraOnly.js`, which sends a starter account back to Home.

## Quick lesson (lesson.html)
Home links to `lesson.html`: one class, one day. Title, learning target, bellringer problems with answers, agenda and exit ticket, or paste a whole lesson and it splits into the boxes (`js/quickLesson.js`). It saves the same week format the board reads, as a private week in `teacher/{uid}/weekfiles/<id>`, approved in `weekfiles/index`, so the board, Remote, Home and Library show it with no other changes. A private week for that Monday is edited in place; a week built into the code is copied to `ql-<monday>` first (labelled "(edited)"); otherwise a blank week starts, with five empty days for every class. "Also save this lesson to" copies it to other classes. "Save and open the Remote" opens `remote.html?week=…&period=…&day=…`.

### PDF notes
The Notes box on Quick lesson takes a PDF (up to 20 pages). `js/pdfNotes.js` draws each page in the browser with pdf.js (vendored in `js/vendor/pdfjs`, Apache-2.0) and saves it as a JPEG in `teacher/{uid}/pdfpages/<id>_<n>`, with `teacher/{uid}/pdfs/<id>` as the summary. The day gets `pdf: { id, title, pages, w, h }`. On Guided Notes each page is two frames (top half, bottom half) under the pen; "Whole page" shows all of it. The exit ticket follows the last page. Students on live notes see the page name, not the picture.

## Rosters (rosters.html)
"Import a class list" reads a CSV (Google Classroom, PowerSchool, a gradebook or a sheet). A Period, Class or Section column sends each student to their period; otherwise they go to the period picked on the page. `js/rosterImport.js` keeps the first name only ("Ava"; two students with the same first name in a class keep a last initial, "Ava R.", until the teacher renames one), so last names are never saved. Paste-and-fill shortens names too unless the box is unticked.

## Student games left open
The Remote closes a Vault Raid room or live notes session that nobody has touched for 24 hours the next time it opens (js/liveRoom.js, js/liveNotes.js, `LEFT_OPEN`). Closing deletes the room and the students' names and answers, the same as tapping Close.

Send to students (`js/pushCore.js`): every math tool, calculator and Find panel has a send button in its title bar. A Find panel sends its problem as a live notes check-in, with its key, other accepted answers and bank id; a tool sends on its own (students explore their own copy, nothing to submit) or goes beside the open check-in. On the board the button asks the Remote that runs live notes (`tools.lns`), since only the Remote referees. The Remote groups the answers that mean the same thing, and can put on the board an answers chart or two students' work side by side, never with names. After a check-in it can send a fresh try, or Show Steps (the walk is worked out on the Remote and sent in the room doc as `stp`), to only the students who didn't get it: the room's `ci.to` and `stp.to` say who, and each student's own `s` doc carries `cin` and `st`. A check-in sent from a panel shows over any screen (`#lnstage`). No new Firestore rules. Tests: `node tools/board/push.test.mjs`.

## Plan (one tab row)
Plan the Week, Week Review, Week Builder, Planner, Standards, Question Bank and Library share one "Plan" tab row (`mountPlanNav` in `js/studentsNav.js`), and Home's side panel shows Plan and Library only. A starter account sees no Plan row (the other six pages are Calera-only).

## Students (one tab row)
Student Progress, Grades, Assignments, Class Data and Student Work share one "Students" tab row at the top (`js/studentsNav.js`), and Home's side panel has one Students link. They stay separate pages, so old links work. Progress and Grades share the period picked (`anchorboard-students-period` in the browser).

## Your data (account.html)
Settings on Home links to `account.html`: a count of everything the account saved, and "Delete all my data" (type DELETE). `js/accountData.js` deletes every document under `teacher/{uid}/` (its `COLLECTIONS` list), any student game room the teacher left open, and the posted Class Pages under `pub/{uid}/`, then signs out. **When a new folder is added under `teacher/{uid}/`, add it to `COLLECTIONS`.**

## Adding a week
1. Copy `data/week5.js` to `data/weekN.js` and replace the content (dates, agenda, supplies, reminders, learning targets, bellringer problems with verified answers, file links).
2. Add it to `data/weeks.js`. The newest week whose Monday has arrived opens by default.
3. Student-facing content only. Never add tests or teacher keys. The repo is public.

Teacher only. Students never sign in to the teacher's pages; in a Student Game they join with a code and no account.

## Guest teacher (sub days)
`sub.html` runs the board on one device with no sign-in: https://anchorboard.web.app/sub.html.
Nothing is saved and it never touches the teacher's account or rosters. Put this link in the sub plan.

## Guided Notes
A day with `notes` in the week file gets the step-by-step Guided Notes screen and the paper notes from the same content.
`data/weekN.js` is generated. Add notes to the week file and rebuild with `tools/weekly_kit/build_week.py`; never edit the data file by hand.
The real week files hold answer keys, so they live in the week's Drive folder, not here. Paper notes: step tables never split across pages, the exit ticket sits on its own page, and the build warns past 4 pages.

## Week Builder (print from the site)
`builder.html` (teacher sign-in): pick a week and class, edit bellringer problems, and print the student sheet and teacher key from the browser. `js/weekSheets.js` holds the print layouts, matching `tools/weekly_kit/docs.py`.
Edits save to `teacher/{uid}/weekfiles/{weekId}` in the private account, never to this repo. The site cannot check math, so the key counts any problem changed on the site as not re-checked. `builder.html?demo` runs on one device with nothing saved.
So far: bellringer sheet and key, and guided notes (student copy and key). A published week has no exit ticket answers, so the notes key says so until the week file is loaded. Still built by the weekly kit: homework, study guide, speed dating.

## Record a lesson
On the Remote, "Record a lesson" records the lesson stage (not the controls) and saves a video to the device for uploading to Schoology. `js/recorder.js`. The microphone is off unless turned on, and nothing is uploaded or stored by the site. It warns before recording while a student name tool is showing.

## Library
`library.html` lists every week in `data/weeks.js` by class, with search, and opens any day on the Remote (`remote.html?week=&class=&day=&screen=`).
Nine weeks and unit labels are typed in `data/library.js`. Leave them out when not known; never guess.

## Class Data
`data.html` (teacher sign-in): paste or load a CSV of results (Magma Math, a quiz, an exit ticket), pick the student and score columns, and see class averages and who needs help, by skill and by student.
Student results save only under `teacher/{uid}/data/...` in the private account. NEVER commit student names or results to this repo, including in tests or examples. Roster numbers can be saved instead of names.

## Review Games
Games the teacher runs from the Remote while the board shows them. Students never sign in or use a device.
`games.html` is the Game Library (teacher sign-in, `?demo` for testing). Vault Raid, Review Board, Class vs. Teacher and Rapid Fire are up front; the other eight board games sit in a "More board games" drawer here and "More games" on the Remote (`FRONT_KINDS` / `MORE_KINDS` in `js/games.js`). Nothing was removed. It describes the games and lists every question set as a card with Play, Edit, Copy and Remove, filtered by class and searchable. Each set can be given to classes (periods); the set's `per` list lives in `games/index`, and an empty list means every class. Play opens `remote.html?screen=game&period=<p>&set=<id>&game=<kind>`, which starts that game for the period unless one is already running. On the Remote, sets for the period on screen come first and the rest sit under "Sets for other classes". To make a set, paste a table of `CATEGORY | POINTS | QUESTION | ANSWER` lines (or tab-separated), check it, and save it as a question set. A FINAL line adds a final wager question. A set can also be started from a week's problems.
Sets are private: `teacher/{uid}/games/index` and `games/s_<id>`. Never commit question sets or answers to this repo.
On the Remote, the "Review Game" screen shows the Review Board (categories and point tiles). A private panel beside the board picture shows the answer before the class sees it, scores each team right or wrong, runs a timer, and has undo. Each period keeps its own game at `games/live_<period>`. `js/games.js`, `css/games.css`.
Treasure Chests uses the same sets: one question at a time (easiest first), every team answers on whiteboards, the teacher taps the teams that were right, and each of those teams opens one of nine chests (points, double, steal, swap, lose some or empty, drawn when it opens). Undo steps back one move.
Class vs. Teacher uses the same sets: the whole class answers each question on whiteboards, and the teacher gives the point to the class or to themselves (the name on the board is editable). Two progress rings fill toward the goal (first to 5, 7, 10 or 15).
Trashketball uses the same sets: every team answers on whiteboards, the teams that were right score the answer points (0, 1 or 2) and each send a shooter to toss a paper ball at a can from the 1, 2 or 3 point line. The teacher taps "Made it from…" or "Missed" and the board shows the court and the result. Undo steps back one move.
Mystery Tiles uses the same sets: the teacher types a mystery phrase (and an optional hint) that hides behind 12 numbered tiles. Teams that answer right each flip a tile (+10). A team that guesses the phrase scores 50 plus 10 for each tile still covered; a wrong guess costs nothing. Then a new mystery or the final scores.
Ring Race uses the same sets: every team has a ring on the board. Each question, the teams that were right move one step (tap a right team again on the Remote to mark it fastest for a bonus step, which can be turned off). First to close the ring (5, 7, 10 or 12 steps) wins.
Bingo uses the same sets: the Remote panel links to `bingo.html` (Print the cards), which prints numbered paper cards from the set's distinct answers (5 by 5 with a free middle when there are 24 or more answers, else 4 by 4 or 3 by 3; at least 9 needed). Cards come from a seeded shuffle, so they only match the game that printed them, and the Remote can rebuild any card by number to check a Bingo claim. Questions are called in a shuffled order; showing an answer marks it called.
Tug of War uses the same sets: the room splits into two sides (names editable, Blue and Gold by default). Each question the teacher taps which side was right (or both, or neither); a right side pulls the rope one step its way. First side to pull the marker past its line (3 to 8 steps) wins.

Rapid Fire uses the same sets: the whole class plays against the clock (30 seconds to 3 minutes). The teacher taps Right, Missed or Skip and the next question shows at once; the board shows the count, the streak, the last answer and the class record for that period to beat. The round ends on its own when time runs out.

Prize Wheel uses the same sets and the Treasure Chests flow: every team answers, the teacher taps who was right, and each right team spins a 12-wedge wheel on the board (+10 to +50, double, steal 25, swap, lose 15 or nothing). The Remote draws the wedge and adds the prize; the board turns the wheel to it and shows the prize when it stops.

Code Breaker uses the same sets and the Treasure Chests flow: each right team scores 10 and calls out a guess at a secret code (3 or 4 different digits) that the teacher types on the Remote. The board marks each digit (right spot, in the code but wrong spot, not in the code) and keeps every guess on screen. Cracking the code scores 50 and starts a new one.

Import: the set editor on games.html can bring in a question list from another tool. Choose a CSV file or paste cells copied from a sheet. It reads the Blooket, Wayground (Quizizz), Gimkit and Kahoot spreadsheet templates, any sheet with Question and Answer columns (plus an optional Category or Topic column), and plain question, answer lists. Multiple-choice answers come in as the right option's text, with an option to write the choices into the question. Questions with no category are split into PART 1, PART 2…; the board holds 6 categories of 6. Nothing is saved until the teacher reviews the table and taps Save. The importer is js/importSet.js.
Results: when a game reaches its final scores, the Remote saves a short summary to `teacher/{uid}/games/results` (date, period, game, set, team scores, winner, right answers per category, and the students on each team when the teams came from the Group maker). Class Data (`data.html#games`, `js/gameResults.js`) shows who won by day and period with a "Bonus given" box, each student's wins and wins still owed a bonus, and class growth over time. Names stay in the private account and never show on the board.
The games are original to Anchor Board. Do not copy the name, look or art of any other review-game site.

## Student Game: Vault Raid (students on Chromebooks, no sign-in)
The "Student Game" screen on the Remote opens a game students play on their own devices. `js/liveRoom.js` (Remote panel, board screen, referee), `play.html` + `js/play.js` (student page, anchorboard.web.app/play), `js/vaultCore.js` (shared rules: answer checking, codes, names), `css/play.css`.
- The teacher picks a question set, a length, and whether students pick their name from the period's roster (shown the way it is on the Rosters page) or type it, then opens the room. The board shows the address and a 6-digit code.
- Students type the code, pick their name, and set a secret vault code (3 different digits, 1 to 9). Each right answer earns coins (10, more on a streak) and a hack (up to 3). A hack is one guess at a classmate's code; each digit is marked right spot, wrong spot or not in the code. Cracking a vault takes 25% of its coins (at least 10) and the owner sets a new code behind a 45-second firewall. Anchor Board's own game; not a copy of any other site's mode.
- Every question has a work pad. Its picture goes to the Remote with each answer (or every few seconds with "See work live"). The Work tab shows every pad; "Show on board" puts one up, without the name unless the teacher picks "Show with name".
- The Remote is the referee: it checks answers (the Answers tab shows every first try by question; "Count it right" counts a close miss and accepts that answer from then on; while you go over missed questions, the same answers for the question on the board show in the go-over box) and hacks, so answers and other students' codes never reach a student's device. Keep the Remote open while a game runs; a reload picks the game back up.
- Students sign in as anonymous guests on their own device only (a separate Firebase app, so a teacher signed in on the same device stays signed in). The Firebase project needs Anonymous sign-in turned on.
- Data: `rooms/{code}` (status, name list), `rooms/{code}/p/{student}` (that student's entry), `rooms/{code}/s/{student}` (what the Remote sends that student), and the full game at `teacher/{uid}/games/room`. Closing the room deletes `rooms/{code}` and everything under it. Each student's result goes to Class Data (`games/results`, kind `vault`) only when the teacher turns on saving or taps "Save results". `firestore.rules` limits a student to their own entry, while the game is open, with set fields and sizes.
- Free-plan budget: about 2 to 3 writes per question per student. A 10-minute game with 30 students uses roughly 3,000 of the 20,000 free daily writes; "See work live" adds more.
- The board and Remote show a QR code that opens `play.html?code=<code>`, so a scan skips typing the code (`js/vendor/qrcode.js`, qrcode-generator 1.4.4, MIT).
- Testing: run `firebase emulators:start --only firestore,auth` and open pages on localhost with `?emu`.

## YouTube music (js/ytMusic.js, css/ytmusic.css)
Background music from YouTube, beside the built-in music in the Sound menu. On the projected board a frosted pill sits at the top centre (it fades with the other corners); on the Remote and Board Builder it sits in the top bar, and the Sound menu has "YouTube music". The pill opens a panel: the video, play/pause, Loop, volume, "Search YouTube or paste a link", quick searches and the last 8 picks. Minimize tucks it back into the pill and the music keeps playing.
- It uses the shared sound settings: `S.sound.src` ("yt" or "gen"), `S.sound.yt` ({ id, list, t, ch, e }), `S.sound.ytr` (recent), `S.sound.ytl` (loop). Music on/off, the M key, the music volume and "Sound plays on" work the same for both; picking a built-in style switches back to it. Only the device that plays loads the YouTube player (youtube-nocookie), and timer bells lower it like the built-in music.
- Search calls the YouTube Data API from the browser with the teacher's own key, saved once from the panel at `teacher/{uid}/keys/youtube` (a folder linked screens cannot read). Never put a key in this repo. Restrict the key to the YouTube Data API v3 and to anchorboard.web.app. SafeSearch strict and embeddable videos only. With no key (and on the sub page) a pasted link still plays and search opens YouTube in a new tab.
- Saved library: the panel has Saved and Find tabs. Save (beside Loop) or the bookmark on any row asks for a name to remember it by, an optional folder (made on the spot) and optional class periods. The library shows only those names, never the link. Folders can be renamed or deleted (their videos move to no folder). The panel opens on the current period's saves when there are any. Kept at `teacher/{uid}/music/library` as `{ f: [{k, n}], s: [{k, id, list, n, f, p}], at }`, up to 150 saves and 30 folders (`cleanLib` checks the shape); linked screens cannot read it. On the sub and demo pages it lasts only for that tab.
- Spotlight (studio.html, js/spotlight.js): a Music button in the bottom toolbar opens the same panel above the toolbar (`.ytpanel.onspot`), through `studioApi().music()` and `listen()`. It is the same player and library, so switching tabs never restarts the music; a green dot on the button shows it is playing. The music panel and Spotlight's own sheets close each other.
- Search key setup: the panel shows four short steps (enable YouTube Data API v3, create an API key, restrict it to `https://anchorboard.web.app/*` and to that API, paste it). Guest boards (sub, demo) never show the key form.
- Tests: `node tools/board/ytmusic.test.mjs` (links, the saved shape and the library).

## Design rules and the queue
Read `DESIGN.md` before changing how anything looks or behaves. Search `QUEUE.md` for the item you are working on (finished items are in `QUEUE-ARCHIVE.md`) instead of reading it whole. Scout before building.

## Two build lanes
Two Claude threads (school account and personal account) push to `main`. Fetch and check the head of `main` before every push, and re-read any file you are about to overwrite.

## Hosting + Google

- Live: https://anchorboard.web.app/ via Firebase Hosting (free Spark plan), and via GitHub Pages (https://eddiesteers777.github.io/steers-class-board/) as a fallback. The Firebase Hosting site `anchorboard` already exists; no custom domain is used and nothing needs to be bought. The old focalboard.web.app address forwards every page to anchorboard.web.app (`hosting-redirect/`, its own deploy step).
- Each push to `main` also publishes `firestore.rules` to the live database (`.github/workflows/firebase-hosting-deploy.yml`). Change rules here, never in the console, or the next deploy overwrites the console.
- Hosting skips `*.md`, `*.log`, `*.patch`, `firestore.rules`, `tools/` and `functions/` (see `firebase.json`), so work notes are not public on the site. The repo itself is still public on GitHub.
- Google Search Console: property for the Pages URL, verified by HTML file, sitemap submitted. Google indexes only the public pages (`/` and `home.html`); every app page carries `noindex` and the classroom content sits behind teacher sign-in, so it is not searchable.
- SEO files in repo: `robots.txt`, `sitemap.xml`, `favicon.svg` + `icons/icon-192.png` / `icon-512.png` / `icon-maskable-512.png` (navy "S"), canonical + Open Graph tags on `index.html` and `home.html`, WebSite JSON-LD on `home.html`.

## Keys and secrets

- `js/firebaseConfig.js` holds the Firebase web settings, including the Google API key. They are public by design: every Firebase site sends them to the browser. The data is protected by `firestore.rules` and by the key's restrictions in Google Cloud (allowed websites: the anchorboard, steers-class-board and firebaseapp.com addresses; allowed APIs: Identity Toolkit, Token Service, Cloud Firestore). The connector repeats the key in `connector/wrangler.jsonc`.
- Real secrets are never in this repo: deploy tokens and the connector's Google sign-in secret are GitHub repository secrets, the Anthropic key is a Firebase Functions secret, and each teacher's YouTube search key is saved in their own account.
