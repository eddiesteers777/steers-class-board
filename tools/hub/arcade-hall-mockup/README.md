# Arcade hall mock-up (Dec 22)

A walk-around 3D front door for the Student hub, for Eddie to look at. It is a mock-up: nothing in the site uses it, `tools/` is never hosted,
and every name and score in it is a sample. It reuses the hub's own 3D code (js/shape3d.js, js/kid3d.js, js/pets3d.js, js/vendor/three.min.js).

    cd build && npm install && node build.mjs     makes arcade-hall.html (the page) and local.html (open this one)
    bash cam.sh TAG 1366 768 f "a=visit('golf')"   takes pictures (needs Playwright)
    node chk/real.mjs keys|touch|calm|nogl|mean    real keys and taps; prints every save and fetch it sees (there should be none but the web fonts)
    node chk/speed.mjs                             draw calls, triangles and the page's own work per frame

BRIEF.md says how it is put together and what each file is for.
