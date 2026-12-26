# Kart country: where the ideas came from (Dec 26 2026, QUEUE 404)

Read by the research helpers on Dec 26, 2026. **Ideas and numbers only** unless a line says code: nothing here was copied into the game without its own notice at the top of the file that uses it. No names, characters, items, art, sounds or tracks from any other game are used.

## Driving feel
- Glenn Fiedler, "Fix Your Timestep!": https://gafferongames.com/post/fix_your_timestep/ (rules at a fixed 60 steps a second, the picture shows the place between two of them)
- Marco Monster's car physics, as kept by rsms: https://rsms.me/etc/car-physics/ (grip as the travel direction being pulled toward where the car points)
- spacejack/carphysics2d (MIT): https://github.com/spacejack/carphysics2d
- mrdoob/Starter-Kit-Racing (MIT; Kenney 2023, mrdoob 2026): https://github.com/mrdoob/Starter-Kit-Racing and the kit it comes from, https://github.com/KenneyNL/Starter-Kit-Racing
- bridge-mind/turbo-kart-rush (MIT): https://github.com/bridge-mind/turbo-kart-rush (how a follow camera eases)
- Dostam-07/Race-off (MIT): https://github.com/Dostam-07/Race-off (ghosts, lowering the picture's size before dropping frames)
- jakesgordon/javascript-racer: https://github.com/jakesgordon/javascript-racer

## Rivals
- Game AI Pro, chapter 39, "Representing and Driving a Race Track for AI Controlled Vehicles": https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter39_Representing_and_Driving_a_Race_Track_for_AI_Controlled_Vehicles.pdf
- Game AI Pro, chapter 42, "A Rubber-Banding System for Gameplay and Race Management": https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter42_A_Rubber-Banding_System_for_Gameplay_and_Race_Management.pdf (change skill before speed; keep any help small and out of sight)
- "The Pure Advantage: Advanced Racing Game AI": https://www.gamedeveloper.com/design/the-pure-advantage-advanced-racing-game-ai

## Sound (js/kartSound.js, js/kartSoundBake.js, js/kartMusic.js)
- mrdoob/Starter-Kit-Racing (MIT; Kenney 2023, mrdoob 2026), its engine, impact and audio files: read for ideas only (three pretend gears with the pull cut for a moment at each change, a few soft pops when the gas is let go). No code copied: the engine, the hits and everything else here are our own.
- Kevin Karplus and Alex Strong, "Digital Synthesis of Plucked-String and Drum Timbres", Computer Music Journal, 1983 (how the guitar's strings are made: a published method)
- The tunes were written for this game, note by note, in js/kartMusic.js. Nothing is recorded or sampled.

## Looked at, not used (their license doesn't allow copying, or there is none)
- SuperTuxKart (GPL): https://github.com/supertuxkart/stk-code
- geoffmyers/engine-sound-lab (GPL): https://github.com/geoffmyers/engine-sound-lab

## Running well on weak computers
- MDN, WebGL best practices: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
- Arm, Mali GPU best practices: https://armkeil.blob.core.windows.net/developer/Arm%20Developer%20Community/PDF/Arm%20Mali%20GPU%20Best%20Practices.pdf
- MDN, using the Gamepad API: https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API

## Free drive
- What reviewers praised in this year's big open-world games was density and a world that reacts, not size. That is all that was taken: no crime, no weapons, no city, no characters.
