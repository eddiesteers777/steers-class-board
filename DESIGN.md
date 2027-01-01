# Anchor Board — design rules

Adopted Nov 16, 2026. The principles and the spacing, radius, type and motion numbers come from
Eddie's other project's design system. Only the method was brought over: none of its colours,
branding or content. The colours and fonts below are the ones this site already uses.

## The idea: premium is calm
One quick glance, one clear action. The reader is a teacher mid-lesson, one hand on the
Chromebook, with students watching the board. If something makes the teacher pause, cut it.
The site works for the teacher; the teacher never works for the site. When in doubt: calmer,
simpler, one less thing.

## Name and logo (Nov 16, 2026)
- The site is called **Anchor Board**. Eddie wants a name he could sell, so the product name never includes "Steers".
  His own class details (Mr. Steers, Calera Middle School, the class pills) stay as content.
- Logo: the "Ring anchor" (Eddie picked option B on 2026-11-17 for the Anchor Board rebrand): the two rings open at
  the top and become an anchor's arms, white shank and crossbar, amber eye. `brand/logo.svg` (also `favicon.svg` and
  `icons/`). Symbol only, no letters. It replaced the earlier "progress rings" target. It must not look like the Southbound logo.
- `css/theme-rings.css` carries the logo onto the pages: the navy gradient (#173F86 → #0B2559 → #081B45),
  faint rings in the background, the rings mark on stage card titles and the learning target, and a
  four-colour line (paper, light blue #B9D3EE, sky, amber) under headers. Load it after `console.css`.
- The Anchor Board logo (`brand/logo.svg`) is on the projected board header. It replaced the Calera seal per Eddie on 2026-11-17.

## Rules
- **One screen, one job.** One main thing to look at, one primary action, at most one secondary.
- **Nothing covers the lesson.** Tools sit on the shelf beside the stage. Only something the
  teacher chose to float may sit over lesson content. Nothing ever covers a control.
- **Panels (Nov 18).** Every tool and lesson panel works the same way: on the shelf, floating, minimized to a
  live chip at the foot of the shelf, or off. One card style for panels wherever they sit (the ring-theme card).
  A layout sets the screen and the panels together. Panel controls on the projected board fade with the rest after 4 s.
- **Board Builder and stickers (Nov 21).** `studio.html` is the one place to build a board: Look, Panels, Stickers, Lesson.
  It is the Remote with a builder rail, so it edits the live board. Stickers are decoration the teacher chose, like a
  floated panel: they sit over the lesson and under the panels, and only the Board Builder can pick one up. Pictures and
  symbols come from a fixed list; word stickers are the teacher's own short text. No photos or uploads on stickers
  (a slide can hold the teacher's own pictures: see Slides).
  Since panels cover stickers on the board, a new sticker goes to an open spot the class can see, and a covered one
  shows faded in the builder. Controls for the picked panel or sticker sit outside the scrolling list, so picking
  something never moves what is under the finger.
  A saved board can be a lesson's own board (week + class + day, `tools.dayb`): the device that moves to that lesson
  (a day or period tap, the morning's fresh start, the bell timeline) switches to it; other screens just follow the state.
- **Slides (Nov 21).** The Board Builder's Slides side builds a lesson's slides the way Google Slides does: tools across
  the top, the day's slides down the left, the slide in the middle, notes under it. Nothing is a fixed format: the
  built-in screens (Today, Agenda, Bellringer, Notes) come in as ordinary pieces to move, restyle or delete, and live
  fields (`{{agenda}}`, `{{target}}`…) fill in each day's plan, so a teacher designs their own board once.
  - A lesson's slides (week + class + day) and the every-day slides (at most 6) are the board's **Slides** screen.
    Every-day slides open every lesson unless that day skips them. Next shows a slide's pieces one at a time, then the
    next slide; past the last slide it goes on to the next screen, and Back comes the other way.
  - The editor has its own week, class and day, so building ahead never moves the live board. Only **Show on board**
    does, and the board follows a lesson change to its slides unless a game, live notes or the seating chart is up.
  - One drawing (`js/slideView.js`, 1600 × 900 units) for every place a slide shows: editor, thumbnails, Present,
    board, Remote. Words shrink to fit their box instead of spilling out. Speaker notes show on the Remote and the
    builder, never on the board.
  - Pictures are the teacher's own, shrunk on the device (1600 px, under 720 KB) and kept in the teacher's own saved
    data (`slideimg/<id>`): not in Firebase Storage, which needs a paid plan, and never in the repo. With no wifi a
    picture still goes on the slide and goes up when the wifi is back.
  - **One job each (Nov 24, Eddie: "what place should Slides serve?").** Slides is where a lesson is built, ahead of
    time; Spotlight is where it is taught. So Slides does not present: Present was cut, and its one big amber button is
    **Teach this slide** (the board goes to that lesson and Spotlight opens on the slide, live). Slides keeps one bar of
    its own: the lesson row (‹ week ›, class when there is more than one, Mon–Fri, saved, Teach this slide, ⋯) sits in
    the Board Builder header (`#slBarSlot`), with the tools under it. The ⋯ holds Start from my plan, Copy to another day
    or class, and Put it on the board, stay here. A slide that has a Spotlight screen gets an "In Spotlight" badge.
  - **Panels, bank problems and Show Steps on a slide (Nov 24, Eddie: "finish slides").** A slide can carry panels
    (`pn`: timer seconds, target, agenda); Spotlight opens them once when it reaches that slide's screen (`pa` on the
    screen remembers it), so one closed in class stays closed. Bank > Practice problems makes one slide per picked
    standards-bank problem with its answer on Next. Bank > Show Steps puts a walkthrough (`k:"wk"`) on a slide; it
    counts as (steps - 1) Next presses, and the board only plays it once the teacher has checked it (adding it from
    Slides with "Looks right, add it" checks it). Spotlight's Next shows a slide's on-Next pieces before the next screen.
  - **Slides builds Spotlight, several at a time (Nov 24, Eddie: "the spotlight is the main focus and the slides panel is
    just a way to quickly edit a lot of panels at one time and get a lot of layouts set up for class").** Select at the
    top of the slide list ticks slides (tap while selecting; Shift- or Ctrl-click any time; Shift ticks a run). The bar
    then has one amber button, **Put N in Spotlight** (a Spotlight screen for each, in list order; ones already there
    keep theirs), and Panels (timer, target, agenda for all, "(some)" when mixed), Duplicate, Copy to… ("Copy N
    selected"), Hide/Show and Delete. Each is one Undo step across both lists. The Grid menu adds 1, 3, 5 or 10 of a
    grid at once, and the new slides come in ticked, ready for Panels or Spotlight. On a phone the bar is pinned at
    the left of the slide strip: the count, Spotlight, and the rest under More.
  - **Grid, glass blocks and themes (Nov 26, Eddie: "the layouts aren't the premium panel looks ... make it fit and look
    good on the Spotlight view"; "a lot of premium options that are easily dynamic").** The old layouts are gone. A
    slide is built on a **Grid** (15, Nov 26 "could we add more layouts?": One, Two, Three, Four, Six, Four across,
    Big + side, Side + big, Big + three, Two over one, One over two, Question + answer, Title + two, Title + three,
    Title + big; tools/board/slides.test.mjs checks every grid stays in the frame with no overlaps) inside one frame (`FRAME` in js/slides.js: x 40, y 90, 1520 x 693, gap 24) that stays clear of Spotlight's top
    corners and its bottom dock; the editor shows that frame faintly ("Spotlight keeps this clear"). Grid has New slide
    and This slide (re-fits the slide's blocks into the new grid). The slide's pieces are **glass blocks** (`gl: 1`,
    `gl: 2` for the amber-edged answer, target or missing word), drawn with the same finishes as the panels
    (js/panelStyle.js), so a slide in Spotlight reads like its panels. Blocks snap to the grid and frame (Alt frees
    one). **Look** is one menu with two tabs, Theme and Background (one place per job): 18 ready-made themes, each
    shown as a picture of the slide, plus Make your own (any panel color, finish, corners, how solid) and Use on every
    slide of this day. A slide's theme is `th` {c, f, o, r}; none means Match my panels (Spotlight's frosted glass),
    and "My board colors" follows the teacher's color scheme. Themes add no new colors, finishes or corners.
  - **Glass Studio (Nov 27, Eddie picked option A from the mockups).** While Slides is up the page wears Spotlight's dark glass:
    the navy glow behind, one glass header bar, the slides on a glass rail, and the tools in one glass dock under the slide (every
    tool named under its icon, like Spotlight's toolbar). The picked block's own tools float in a one-row glass bar beside it
    (`#slCtx`: above it, else under it, else in the top strip Spotlight keeps clear); a phone keeps them in the dock, Done first.
    Notes are a one-line strip that opens while typing. **Spotlight buttons** in the dock marks where Spotlight's corners,
    toolbar and Next/Back sit over the slide (`SPOT_GHOST` in js/slideEditor.js, about where; remembered on the device).
    Board mode, Spotlight and the menus keep their own look.
    The glass follows the teacher's **Site colors** (Nov 27, Eddie: Slides "got disconnected" from the theme): every tint is a
    `--gs-*` name at the top of the Glass Studio block in css/slidedit.css. Anchor navy keeps the exact approved colors; the
    other schemes mix the same dark glass from their `--s-*` colors (Plum is plum glass, Forest green glass). Light and Night
    both keep the dark glass. The slide itself keeps its own Look theme, since that is what students see.
  - **Aurora glass (Nov 27, Eddie: "yes on aurora glass").** The one approved new background: sky and blue glows with a touch of
    amber on deep navy (`gradCss("aurora")` in js/slides.js, a gradient id like the others), behind clear navy glass blocks. The
    theme sets the background too (`THEMES` entries may carry a bg); a new grid slide made from an Aurora slide keeps the glow, and
    picking another ready-made theme takes it off.
  - **Screens list (Nov 21, Eddie: "get rid of some of those tabs"; Slides is the main one).** Slides comes first as
    a card ("6 slides for Monday", "Slide 2 of 6 on the board"). Tapping it puts the slides on the board and opens a
    list of that day's slides as small pictures (every-day ones tagged); tapping one shows it. Then the screens used
    every day (Seating Chart, Whiteboard, Timer, Student Game), then **More screens**. On a day with slides, Today,
    Bellringer, Guided Notes and the Agenda live in More screens, since the slides hold them; on a day without, they
    stay out front. Guided Notes and Speed Dating show only on days that have them. A screen that is up while tucked
    in More screens is named on the closed fold. Next and Back still walk every screen in order.
- **Premium finish and site colors (Nov 23).** Eddie asked for the Spotlight tab's premium look across the whole site
  ("not necessarily glass everywhere") and a setting that changes the site's colors. `css/skin.css` loads last on every
  teacher page and `js/scheme.js` loads first in `<head>` (so nothing flashes). Neither is on the projected board
  (board.html, sub.html, demo.html) or the student pages: the board keeps its Board look.
  - Glass only on what floats over the page: the top bar (sticky, frosted), menus, dialogs, the hero card's buttons.
    Everything else is a solid card: one hairline, one soft layered shadow, a small lift on hover for links.
  - Buttons and tabs echo the Spotlight toolbar: the scheme's gradient with a top highlight, Spotlight amber for the
    one next step, pill tabs on an inset track.
  - **Site colors** (Home > Settings): 9 accent schemes (Anchor navy, Royal, Ocean, Teal, Forest, Plum, Berry, Crimson,
    Slate) and Light / Night / Match device. Saved on the device (`anchorboard-scheme`) and in the account
    (`settings/site`); Home applies a newer choice from another device. Amber, green and red keep their meanings in
    every scheme.
  - How colors are wired: page styles use `var(--s-acc,#1B4FBF)` (scheme accents) and `var(--k-sub,#F6F9FD)`,
    `--k-ok-*`, `--k-bad-*`, `--k-warn-*`, `--k-ink`, `--k-mute`, `--k-bd` (Night swaps). The fallback is the old
    color, so a page without the skin looks exactly as before. New page CSS should use these names, not raw hex.
  - Anything drawn as the board (`#stage`, the tool shelf, Spotlight, slide drawings, look previews) is pinned back to
    the board palette, so the scheme and Night never change what students see. Printing is always light.
- **Glass teaching screens (Nov 28, Eddie: "make them match slides").** The Remote and the Board Builder wear the same dark
  glass as Slides and Spotlight: the navy glow behind (in the teacher's site colors), a floating glass header, the controls on
  a glass rail, the day strip and Back / Next on a glass bar (`css/glass.css`). A page opts in with `<html data-glass>`, and
  `js/scheme.js` then always uses the Night colors there, so every card, menu and field reads on dark. Home, the planning and
  student pages, and the projected board keep their own looks.
- **Phone dock (Nov 28).** On a phone, Back and Next sit in a glass bar pinned to the bottom of the screen, with Blank (the
  empty whiteboard; tap again to go back) and Timer (the timer panel on or off) beside them (`css/console.css`, `js/boardApp.js`).
  A Chromebook keeps Back and Next under the board, with no Blank or Timer there. The phone stays awake while a teacher page is
  open (the wake lock, since Nov 16).
- **Class Tracker in light glass (Nov 28, Eddie: "keep it light and not dark").** The Tracker gets the same premium finish
  in light: a soft glow behind the page, frosted white glass for the header, tabs, cards and buttons (`css/tracker.css`, Light
  mode only; Night keeps its colors).
- **"Called on" banner looks (Nov 28).** The board's banner for a Tracker pick has looks (Frosted glass, the default; Night
  glass; Aurora; Gold; Spotlight, big in the middle with the board dimmed; Classic), a size and a place. They are picked on
  the Tracker's Pick tab under "How it looks on the board", with a live preview drawn by the same code as the board
  (`js/callout.js` previewCallout), saved on the device and in `settings/callout`, and sent with every pick as { lk, sz, pos }.
  "Try it on the board" shows the words "Sample name", never a student.
  **Celebrations (Nov 28):** "Got it right!" throws one of Confetti, Fireworks, Star burst, Balloons, Sparkle rain or Golden
  glow (or Mix it up, a different one each time), each with its own sound made in the browser (`js/sound.js` ce_* cues;
  confetti keeps the win fanfare). Picked on the same Tracker fold ("When they get it right"); a tap previews it and plays its
  sound on that device; sent with every cheer as { ce }. Reduced motion keeps only the calm glow.
- **Spotlight teach mode (Nov 28, Eddie: "make the spotlight view better for the board to use in class").** Spotlight is
  for teaching in front of students. After 4 s with no touch every control fades and the slide is all the class sees (the
  pointer hides too); the next touch brings them back, and a faint "3 of 8" stays in the corner. A big Back and a big amber
  Next ("Next step" while a slide has pieces left, shown as dots in the counter); swipe the board or tap its left or right
  edge to move. + Screen and Remove live in the ⋯ menu. The toolbar is a short class toolkit (Focus, Music, Timer, Name
  picker, Target, Traffic light by default); All tools opens the rest and Pin tools sets the toolkit (saved on the device).
  Focus dims the board except a circle the teacher drags (this screen only, not the projected board). `js/spotlight.js`.
- **Vault Raid board pictures (Dec 21).** The Deep Dive sea, submarines, chest, vault and podium are finished 3D pictures in
  `art/raid`, made by `tools/raidart` (see its README). The board only moves them with CSS. Change the art there and pack it
  again; don't mix in drawn SVG pieces or live 3D during play.
- **Student cards: Crest (Dec 25, Eddie: "C2 it is").** Every card a student reads is white (`#1D2126` text, `#5C646D` small text,
  hairline `#DFE2E5`) with a band across the top in the place's own color (`--band`), a line drawing of the place in a ring
  (`--pic`), and a fine line along the band. The main button is the band's color with white text; other buttons are white with a
  hairline. Right turns the band green (`#1B6B47`) with a check. Set a new place's `--band` and `--pic` in `css/crest.css`; write
  nothing else. White on a band must reach 4.5 to 1. Not for the arcade machines, the board or teacher pages. A card over a 3D
  scene is `--cr-over`, not solid white: next to a big solid card Chrome can stop painting the scene. The games' own parts (answer
  pads, boards, the question over the work space, rooms) are in `css/crest-games.css`; flat Arcade games start with
  `body:not(.cp-on)`, so a game on a 3D machine's glass keeps its arcade look. The class games on `play.html` (Vault
  Raid, the team modes, Live Arena) are in `css/crest-play.css`: `js/play.js` puts the game's name on `<html data-game>`, and one
  line there sets that game's band, drawing and page color. Medal buttons, maps, ships, reefs and the game boards stay as they are.
- **Student game modes (Dec 21).** Island Grab, Kraken, Reef Builder and Deep or Done share one frame: the scene fills the
  left, the clock and standings sit on the right, the news runs under the scene (`js/modeStage.js`, `css/modes.css`). The
  scene is kept between redraws and updated in place. Pictures are in `art/modes`, made by `tools/raidart/modes`. Scores
  only go up, no student can lose points to another, and the student's move panel never rebuilds under their finger.
- **Never show the wrong thing while loading.** Show the shape of the screen (a skeleton) until
  the real state arrives. No spinners, and never a flash of another day or period.
- **Never claim what the site cannot know.** No "current period" without bell times. If the
  board is showing a day that is not today, say so and offer one tap back to today.
- **Never a bare screen, never a dead end.** Every empty state says what to do next and has a
  button for it.
- **Phone first for the teacher pages.** Check at 390px wide and on desktop. Single column,
  no sideways scroll. Tap targets at least 44px. Text at least 12px. A label on every field.
  On a phone the page must act like an app: nothing may make it wider than the screen (check the widest status
  message too, "Not connected…"; the Remote's bar and body clip sideways as a safety net), no double-tap zoom
  (`touch-action: manipulation` on every element, `css/console.css`), and fields at least 16px so Safari does not
  zoom in on a tap. Phone layout comes from the page's own width and the screen size, never `innerWidth`, which
  follows a zoom.
- **Restraint.** No new fonts, colours, shadows, gradients or corner styles without asking Eddie (the Nov 23 skin is the approved set, plus the Aurora glow, Nov 27).
- **Motion is quick and quiet.** About 240–260ms, never bouncy, and off for reduced-motion.
- **The games side** (Dec 21, `gamehome.html`, `gamehost.html`, `<html data-games>`): the same tokens and the same game engine
  (`js/liveRoom.js`), never a copy. What a plan can't use stays visible, greyed, with "Games Plus" in words. No prices, no
  countdowns, no upsell pop-ups, and a student never sees a plan.
- **Student privacy.** Nothing a student could be identified by goes on the board unless the
  teacher puts it there (name picker, groups, the Seating Chart screen). No student data in this public repo, ever.

## Colours and fonts in use (the source of truth is the CSS)
- Stage (what students see), `css/board.css`: navy `#081B45`, deep `#0B2559`, blue `#10358A`,
  sky `#7FAEDD`, paper `#F6F9FD`, on-navy text `#F4F7FB`.
- Teacher console, `css/console.css`: background `#EEF1F6`, surface `#FFFFFF`, ink `#0E1B3A`,
  muted `#55627F`, line `#D5DCE9`. Amber `#F2B33D` marks the one primary action and "today".
  Green means live or saved, red means a problem or a test day.
- Fonts: Instrument Sans (text) and Bricolage Grotesque (headings). Printed sheets use Calibri.
- Colour by meaning: amber = do this next, green = fine, red = stop or look. Not decoration.

## Numbers to use on teacher pages
- Radius: card 16–20px, large button 16px, input 10–12px.
- Type: page title 32px on a phone, up to 44px on desktop, line height 1.1; heading 20px/1.3;
  body 16px/1.6; small 13px/1.5; never under 12px.
- Spacing: card padding 16px on a phone, 24px on desktop; gaps 16px / 32px; buttons 44–48px tall.
- Shadow: one soft card shadow, `0 8px 32px` at about 12% of the navy.
- The stage is different: it scales with the board, so its sizes are in `em`, not pixels.

## Open questions for Eddie
- The transfer notes named navy `#0E2A47`, light blue `#A8CCE8` / `#7FB3D5` and the Fredoka font.
  The live site uses the colours and fonts listed above, and amber as the action colour. Nothing
  was restyled. Say if the older palette or a single light-blue accent should replace them.
- The teacher pages have not yet been checked page by page against these rules (see QUEUE.md).

## How work gets done here
1. Read this file. In `QUEUE.md`, search for your item and read only that (finished items are in
   `QUEUE-ARCHIVE.md`). Fetch `main` and check its head: two Claude threads push here.
2. **Scout first.** Look at the live page and the code, write down what is wrong and what will
   change, before building. For a design choice, show Eddie options and build what he picks.
3. Build, then test in a real browser (every page has a `?demo` or guest mode that needs no sign-in).
4. Re-check the head of `main`, push, and confirm the change on the live site.
5. Update `QUEUE.md` when an item moves.
