# Game work: assign a standard, and the games that fit it

**Step 1 is live (Dec 25 2026, PR #416). Step 2 is built on the branch and waits for "push it".** The mock-up it was approved from: open `page.html`, or make one file with `node build.mjs OUT.html`.

Eddie: "I want an easy way to assign students work and sometimes they can play the game of their choice while doing it. Some games though are to specific standards but some can be any standards. Can you build a super premium user friendly dashboard ... Think practically on how I would execute this bc I would want them wondering around the world trying to find which games they can play and can't."
Read as: he does **not** want them wandering.

## What is there now (read from the code)
29 games a student can play alone, in five places: the Arcade page, the Arcade hall, the board game room, Harbor Park and the fair.

| Kind | Games |
|---|---|
| **Any standard** (10) | The Climb, Depth Finder, Crow's Nest, Lighthouse Defense, Cloudstead, Harbor Glass, Four in a Row, Chess, Checkers, Crazy Eights |
| **Made for some standards** (12) | Shot Range 8.27 8.28; Set the Play 8.22 8.23; Bank Shot 8.22 8.23; Pace Light 8.16; Thread the Serve 8.14; Fast Break 8.12; Stripe Pass 7.21 8.25; Paint the Key 7.20 7.22; Read the Keeper 7.14 7.15; Bounce Test 7.2; Coach's Map 7.17; Spot the Slip on 16 of 7th and 8th grade's standards |
| **Never one standard** (7) | Fact Blitz, Slope Golf, Balance Bridge, Signal Finder, Block Drop, Number Merge, Safe Grid |

How many standards the any-standard games have questions for (each one asked for 24 questions in a row):
- **7th: 20 of 22.** None for 7.18 and 7.19.
- **8th: 28 of 30.** None for 8.29. 8.26 has Depth Finder only.
- **Accelerated: 47 of 71.** 22 of the 41 Algebra I standards (3, and 21 to 41) have no game questions yet.

What gets in the way today:
1. A game asks a mix of everything marked Teaching, Reteach or Taught. Nobody can aim it at one standard. Only Depth Finder can be given a standard ("Assign a dive", tucked in Students > Codes).
2. Nothing tells a student which games count. The hall alone has 15 machines.
3. The Climb, Spot the Slip and Signal Finder have no machine in the hall, and Bank Shot opens only from the fair.

## The dashboard: Students > Assignments > Game work
1. **Class**: five cards, each showing what it has and how many are done.
2. **Standard**: what he marked Teaching and Reteach comes first; the whole list is one tap away.
3. **Games**: every game that fits, in two groups (made for it, works with any). Let them choose, or everyone plays one. The ones that don't fit are folded away with the reason.
4. **Done at** 10, 15 or 20 right on the first try, in any mix of the games.
5. **Everything else waits until they finish**: a switch, on to start with. My work and class games always stay open.

After Give, the same page shows who is done, who is working and in what, who hasn't started, and who to check in with (8 or more tries, under half right).

## One set of rules for the whole city
- **One card** in the lobby opens the game itself. Nobody has to walk anywhere.
- **Two signs** (built as one: see Step 2 as built), the same in the hall, the board game room, the park and the fair: *Counts today* and *Opens when you finish*.
- **One counter**, the same corner of every game (built as one slim bar across the top: see Step 2 as built).
- **One picture and one name** for each game, on his page and theirs.
- **An assigned game opens even if its door is closed.** Bank Shot can be given while the fair stays shut.
- Practice only: never in the gradebook, never taken away, no clock added.

## Steps
1. **Give it and play it. Built.** The dashboard, the student's card, 22 games aimed at the given standard, the count, who is done, and the rest waiting.
2. **The city shows it.** The two signs on every machine, court and table, the counter in every game, the pet leading to a game that counts, and a small Game work card on the Remote.
3. **Fill the gaps.** Pick a few students instead of the class; the puzzle games, Slope Golf and Balance Bridge asking his standard; questions for the Algebra I standards that have none. Each needs his go.

## Step 1 as built
- **The student's card is a page of its own in the main lobby**, after the week's question. The 3D lobby isn't loaded until they go there, so the card comes up sooner. Under it: My work, My Path when the teacher sent steps, what opens when they finish (or a way into the lobby, when nothing waits), and See the week.
- **While they work**, the Arcade, the town, the fair, My Path and the Wardrobe say "After your game work". My Path opens for steps the teacher sent. Live class games, notes and My work never wait.
- **A game ends back at the card.** At the goal the game says "You did it" once, over the game, with Keep playing and Main lobby. Everything opens then.
- **Only the games the teacher ticked count,** and a race never does. A race keeps the class's usual mix.
- **Given while they are in a game:** a message over the game says so, with Go to it and Finish this first. While everything else waits, it asks again a minute and a half later.
- **When it saves:** every 5 answers. The Climb, Spot the Slip and Depth Finder save at the end of a round, or when the student leaves.
- **Same standard, same count:** changing the games, the number or the switch keeps everyone's count. A new standard starts at 0, and the dashboard asks first when some haven't finished the old one. When everyone is done, Give something new can be the same standard again, from 0.
- **School hours still hold.** Outside them there is no card, and the lobby says when it opens.
- **The dashboard asks the server every 30 seconds** for the class on the screen, only while the page is showing and that class has game work.
- Code: js/gameWork.js (the list and the rules, shared), functions-hub/games.js, js/gameWorkPage.js, js/gameWorkCard.js, the game work parts of js/hub.js, hubArcade.js, lobbyPage.js. Sample: gamework.html?demo and hub.html?demo&seen&gamework=8.16.

## Step 2 as built (Dec 25 2026, on the branch)
- **One bar over every game that counts:** the standard, its name and "6 of 10 right", across the very top, with the game starting under it. The plan said the same corner of every game; no corner is free in all 22 (names and coins, sound and Leave, and on a phone the answers).
- **It counts as they answer.** What isn't handed in yet is in it. The Climb, Spot the Slip and Depth Finder save when a round ends, so at the goal the bar says "Finish this round to save it", and "You did it" comes with the save. No bar in a race, in a game that doesn't count, or without game work. It only ever names the standard the open game is asking: if the standard changes in the middle of a game, or they play again on the usual mix after they finish, there is no bar.
- **One sign, "Counts today"**, not two: over the machines, the board game tables, the park's stands and Bank Shot's place at the fair, on the Arcade page's cards, and on the panel with their count. The second sign, "Opens when you finish", belongs on the doors, where step 1 put it: while everything else waits nobody can walk among the machines, so no machine ever needs it. The signs go when they finish, and follow a change or a take back.
- **The Game list** has "Counts today, 3 of 10 right" first, with every game that counts in it, wherever it stands or if its door is closed.
- **The pet leads to a game that counts** and carries the count. An assignment that is due stays in Do next under it.
- **The Remote:** a Game work part on the Student hub card: the standard, how many are done, who to check in with, who hasn't started, and a button to the dashboard on that class. With none given, the button says Give game work.
- **What it costs:** one read more each time the Remote's card refreshes (every 30 seconds while it is open), and only for a class that has game work. Students' pages read and save nothing more than in step 1. The 3D sign is one draw for a whole room, made only for a student with game work to finish.
- Code: js/gameWorkBar.js, js/countSign.js, the game work parts of js/hubArcade.js, hallPage.js, hallWords.js, hall3d.js, fairPage.js, fair3d.js, hubRemote.js, functions-hub/games.js (brief) and hub.js (tHub).

## How step 1 fits what is there
- Kept in the teacher's hub record beside the assigned dive (`hubTeach/{uid}`), through the hub server. **No rules change, no new problem store, no change to the week file.**
- Every game that fits already reads its standards from one place (`stds` in js/hubArcade.js), so aiming them is one change, not 20.
- Rounds already say the standard of every answer, and the server counts from them in the save it already makes. Depth Finder and Spot the Slip write their standard as "Depth 8.11" and "Slip 8.11"; the count has to read those too.
- A game hands in ten answers at a time and the page saves about once a minute, so his page would lag. For game work, five at a time, and say on the page when it was last updated.
- "Assign a dive" keeps working. Once this is live, ask Eddie before folding it in.
- Not touched: Vault Raid, Live Arena, review games, assignments, grades, Fact Blitz.
