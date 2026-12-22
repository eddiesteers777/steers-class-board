# The Arcade Hall: brief for everyone on the team

A walk-around, first-person 3D arcade for ONE student: the front door to the Student hub of AnchorBoard, a middle school math site
(grades 7 and 8, ages 12 to 14). Every game in the hub is an old-school cabinet; a wall-size leaderboard can be walked up to and changed.
This is a MOCK-UP for the teacher, Eddie. His words: "immersive", "creative freedom to make this great", "make no mistakes",
"When ever they select a game make it slowly pan into that arcade game screen", "keep it smooth on Chromebooks, add no saves, and keep
reusing the 3D room code", "Build original versions, don't copy a specific game's look", and now:
"Take your time and perfect this every detail. The machines. The shadows, lighting, mechanics, ect..."

## The five mechanics
1. Fall into the game: pick a game and the view slowly (about 3 s) moves into its screen until the screen IS the page. Any key or tap skips.
2. Machines wake up: come near and a machine hops (squash and stretch), its sign flashes, its lights rise, its demo starts.
3. Tickets: finish a game and the machine prints one paper ticket per XP earned.
4. Kick the ball: a soccer ball to walk into or tap; it knocks the machines; there is a goal to find in the south-west corner.
5. Follow your pet: tap your pet and it leads you to what is due next.
Ideas behind them (learn from, never copy): the talk "Juice it or lose it" (maximum response for minimum input: squash and stretch, easing
with overshoot, a flash on every hit, sound at the moment of contact, use shake with care), bruno-simon.com (things to knock about, secrets,
places that react as you arrive), and the official three.js examples (instancing, damped movement, sound timed to contact).

## Hard rules
- NOTHING may save or fetch: no fetch, no localStorage/sessionStorage/IndexedDB/cookies, no analytics, no remote files. State dies with the page.
- The rest of the repo is READ ONLY for you. No git, no publishing, no Artifact tool, no messages to outside services, no installs.
- Work only inside your own copy (see below) and change ONLY the files you own. Need something from another file? Keep your export contract
  exactly as the comment at the top of the file says, and put the request in `needs` in your report.
- Reuse the hub's 3D code: imports like "@repo/shape3d.js" are js/shape3d.js (surf, ell, tube, lathe, ring,
  plate, prism via kit.js flat(), merge, place, turned, curve ...). @repo/kid3d.js has makeMats(T) kinds cloth, gloss, metal, glow ... Read them.
- three.js is a TRIMMED build. Only these exist: AdditiveBlending AmbientLight BufferAttribute BufferGeometry CanvasTexture Color DataTexture
  DirectionalLight DoubleSide EdgesGeometry Float32BufferAttribute FloatType Group HalfFloatType HemisphereLight InstancedBufferAttribute
  InstancedMesh LineBasicMaterial LineSegments LinearFilter LinearSRGBColorSpace Matrix4 Mesh MeshBasicMaterial MeshDepthMaterial
  MeshStandardMaterial NeutralToneMapping NoToneMapping PCFShadowMap PCFSoftShadowMap PerspectiveCamera Plane RGBAFormat SRGBColorSpace Scene
  ShaderMaterial Vector3 WebGLRenderer. (A mesh's .quaternion.constructor gives you Quaternion.) No post-processing, no point or spot lights:
  fake them with painted light (vertex colors, additive quads, baked shading), which is also what keeps Chromebooks smooth.
- Chromebook budget for the WHOLE hall: under 100 draw calls (75 now, reflections included) and under 300,000 triangles (about 263,000 now, reflections
  double everything that stands still). Join still things into the existing groups. No allocations inside per-frame code (no new arrays or
  objects each frame where you can help it). Nothing heavier than now in the pixel shaders. No per-frame shadow maps.
- Comfort: the view never bobs, shakes or tilts by itself. prefers-reduced-motion (the `calm` flag) means no hops, no confetti storm, no gliding.
- Original art only. No real company, team, game or character look, name or logo. Not Tetris, not 2048, not Minesweeper colors-for-colors.
- Colors: navy #081B45, blue #173F86, light #B9D3EE, amber #F2B33D plus each stop's own color `s.c`. Fonts: Bricolage Grotesque (display),
  Instrument Sans (text), Press Start 2P (only on the cabinet screens and the coin door).
- Words students read: plain, warm, short, about a 6th grade level, no hype. Any math shown must be true: check it by hand.
- XP only ever goes up. Tickets are a picture of XP already earned, not a currency, and nothing in the hall costs anything ("FREE PLAY").
- Code style: ES modules, short plain-English comments that say what a part is for, no model names anywhere, match the dense style around it.

## The world
Units: a student stands 97 tall, eyes at 94 (EYE). The hall is x -308..308, z -476..476, ceiling 300 (src/size.js). You enter at z 392 looking
north (toward -z). yaw 0 faces +z (south, the door). Where everything stands: STOPS in src/stations.js. A cabinet is modelled at 0 facing +z,
about 64 wide, 142 tall, z from -32 to 34. Three looks: hall (night, indoors), roof, pier.

## Work like this
    cd HALL && bash copy.sh YOURNAME        -> prints your folder; work there
    node build/build.mjs                    -> builds local.html (fix any warning)
    bash cam.sh TAG 1366 768 f "a=visit('golf')" "b=h.place(-150,-60,0.8);run(4)"   -> shots/TAG-a.png ...
In scripts: h is the hall (h.place(x,z,yaw,pitch), h.visit(id), h.dive(id,cb), h.surface(xp), h.ball, h.tickets, h.look('hall'|'roof'|'pier'),
h.info()), run(n, dt=.05) moves time on without drawing, visit(id) walks up and waits, settle(id) finishes a push into a screen, leave() steps
back. yaw for looking from a to b: Math.atan2(-(bx-ax), -(bz-az)). Always use cam.sh (it lets only two browsers run at once), several pictures
per call, 390 844 t for a phone. python3 contact.py out.png COLS W H a.png b.png ... makes one sheet; then LOOK at your pictures with Read, at full
size for details. Nothing is done until you have looked at it from the start point, from walking distance, and right up close, in all three looks
where it matters, and it looks right. Keep each command under about a minute.
When finished: copy your owned files back over HALL/src, rebuild there only if your files are the ones you changed, and report.
